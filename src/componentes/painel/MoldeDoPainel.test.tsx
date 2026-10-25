// @vitest-environment jsdom
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ErroDaApi } from '@/lib/painel/api';
import { definirProduto } from '@/lib/painel/rascunho';
import { arquivosDoRepositorioDeTeste } from '@/lib/api/teste-api';
import { CLIENTE_VALIDO, outroCliente } from '@/lib/clientes/teste-clientes';
import { criarServidorDeTeste } from '@/lib/painel/teste-painel';
import { MoldeDoPainel } from './MoldeDoPainel';
import { renderizarNoPainel } from './teste-central';

const substituir = vi.fn();
let caminho = '/admin';
let busca = '';
vi.mock('next/navigation', () => ({
  useRouter: () => ({ replace: substituir }),
  usePathname: () => caminho,
  useSearchParams: () => new URLSearchParams(busca),
}));

beforeEach(() => {
  substituir.mockClear();
  caminho = '/admin';
  busca = '';
});

const tela = <MoldeDoPainel><h1>Tela de teste</h1></MoldeDoPainel>;

describe('MoldeDoPainel', () => {
  it('aberto: a barra, o menu com as 7 telas e a tela no meio', async () => {
    await renderizarNoPainel(tela);
    expect(screen.getByRole('heading', { name: 'Tela de teste' })).toBeInTheDocument();
    const menu = screen.getByRole('navigation', { name: 'Telas do painel' });
    expect(within(menu).getAllByRole('link').map((l) => [l.getAttribute('href'), l.textContent])).toEqual([
      ['/admin', 'ProdutosProdutos'],
      ['/admin/precos', 'PreçosPreços'],
      ['/admin/clientes', 'ClientesClientes'],
      ['/admin/linhas', 'LinhasLinhas e categorias'],
      ['/admin/cores', 'CoresCores'],
      ['/admin/configuracoes', 'Config.Configurações'],
      ['/admin/historico', 'HistóricoHistórico'],
    ]);
    expect(screen.getByText('Nada para publicar')).toBeInTheDocument();
  });

  it('não tem o cabeçalho, o aviso do pedido nem o rodapé do site', async () => {
    await renderizarNoPainel(tela);
    expect(screen.queryByRole('navigation', { name: 'Linhas de produtos' })).toBeNull();
    expect(screen.queryByRole('contentinfo')).toBeNull();
    expect(screen.queryByText(/Catálogo em PDF/)).toBeNull();
    expect(screen.queryByRole('link', { name: /Pedido/ })).toBeNull();
  });

  it('marca a tela atual, e o editor de produto conta como "Produtos"', async () => {
    caminho = '/admin/cores';
    const { resultado } = await renderizarNoPainel(tela);
    const atual = () => within(screen.getByRole('navigation', { name: 'Telas do painel' })).getAllByRole('link').filter((l) => l.getAttribute('aria-current') === 'page').map((l) => l.getAttribute('href'));
    expect(atual()).toEqual(['/admin/cores']);
    caminho = '/admin/produto';
    resultado.rerender(<>{tela}</>);
    expect(atual()).toEqual(['/admin']);
  });

  it('diz quantas alterações não foram publicadas, e quando não há nenhuma', async () => {
    const { central } = await renderizarNoPainel(tela);
    expect(screen.getByText('Nada para publicar')).toBeInTheDocument();
    const coleira = central.obter().base!.conteudo.produtos.find((p) => p.id === 'coleira-teste')!;
    act(() => central.editar((r, base) => definirProduto(r, base, { ...coleira, nome: 'Outro' })));
    expect(screen.getByText('1 alteração não publicada')).toBeInTheDocument();
    const cinto = central.obter().base!.conteudo.produtos.find((p) => p.id === 'cinto-teste')!;
    act(() => central.editar((r, base) => definirProduto(r, base, { ...cinto, nome: 'Outro cinto' })));
    expect(screen.getByText('2 alterações não publicadas')).toBeInTheDocument();
  });

  it('antes da central abrir (IndexedDB abrindo), só "Carregando"', () => {
    render(tela);
    expect(screen.getByText('Carregando o painel…')).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Tela de teste' })).toBeNull();
  });

  describe('sem sessão', () => {
    it('manda para a entrada, voltando para a mesma tela', async () => {
      caminho = '/admin/produto';
      busca = 'id=coleira-teste';
      await renderizarNoPainel(tela, { entrar: false });
      await waitFor(() => expect(substituir).toHaveBeenCalledWith('/admin/entrar?voltar=%2Fadmin%2Fproduto%3Fid%3Dcoleira-teste'));
      expect(screen.queryByRole('heading', { name: 'Tela de teste' })).toBeNull();
    });

    it('da tela inicial, vai para a entrada sem parâmetro', async () => {
      await renderizarNoPainel(tela, { entrar: false });
      await waitFor(() => expect(substituir).toHaveBeenCalledWith('/admin/entrar'));
    });
  });

  describe('erro ao abrir', () => {
    it('mostra a mensagem e deixa tentar de novo', async () => {
      const servidor = await criarServidorDeTeste();
      await servidor.entrar();
      let falhar = true;
      const api = { ...servidor.api, estado: () => (falhar ? Promise.reject(new ErroDaApi(502, 'github-indisponivel', 'O GitHub não respondeu. Tente de novo.')) : servidor.api.estado()) };
      const { central } = await renderizarNoPainel(tela, { servidor, api });
      expect(screen.getByRole('heading', { name: 'Não foi possível abrir o painel' })).toBeInTheDocument();
      expect(screen.getByText('O GitHub não respondeu. Tente de novo.')).toBeInTheDocument();
      falhar = false;
      fireEvent.click(screen.getByRole('button', { name: 'Tentar de novo' }));
      await waitFor(() => expect(central.obter().fase).toBe('pronto'));
      expect(await screen.findByRole('heading', { name: 'Tela de teste' })).toBeInTheDocument();
    });

    it('um erro que não adianta repetir não oferece o botão', async () => {
      const servidor = await criarServidorDeTeste();
      await servidor.entrar();
      const api = { ...servidor.api, estado: () => Promise.reject(new ErroDaApi(403, 'origem-invalida', 'Requisição de outra origem.')) };
      await renderizarNoPainel(tela, { servidor, api });
      expect(screen.getByText('Requisição de outra origem.')).toBeInTheDocument();
      expect(screen.queryByRole('button', { name: 'Tentar de novo' })).toBeNull();
    });
  });

  describe('catálogo publicado inválido', () => {
    const invalido = () => {
      const arquivos = arquivosDoRepositorioDeTeste();
      arquivos['content/produtos/coleira-teste.json'] = JSON.stringify({ id: 'coleira-teste', nome: '' });
      return arquivos;
    };

    it('não deixa editar: lista os problemas e leva ao histórico', async () => {
      await renderizarNoPainel(tela, { servidor: await criarServidorDeTeste(invalido()) });
      expect(screen.getByRole('heading', { name: 'O catálogo publicado tem problemas' })).toBeInTheDocument();
      expect(screen.getByText(/produtos\/coleira-teste\.json → nome: Campo obrigatório/)).toBeInTheDocument();
      expect(screen.getByRole('link', { name: 'Abrir o histórico' })).toHaveAttribute('href', '/admin/historico');
      expect(screen.queryByRole('heading', { name: 'Tela de teste' })).toBeNull();
    });

    it('mas o histórico continua abrindo, para voltar a uma versão boa', async () => {
      caminho = '/admin/historico';
      await renderizarNoPainel(tela, { servidor: await criarServidorDeTeste(invalido()) });
      expect(screen.getByRole('heading', { name: 'Tela de teste' })).toBeInTheDocument();
    });
  });

  it('"Clientes" no menu mostra quantos pedidos de cadastro esperam a loja; sem pedidos (ou sem o banco), nenhum número', async () => {
    const servidor = await criarServidorDeTeste();
    await servidor.pedidoDeCadastro(CLIENTE_VALIDO);
    await servidor.pedidoDeCadastro(outroCliente());
    vi.stubGlobal('fetch', servidor.buscar);
    try {
      await renderizarNoPainel(tela, { servidor });
      const clientes = within(screen.getByRole('navigation', { name: 'Telas do painel' })).getByRole('link', { name: /^ClientesClientes/ });
      await waitFor(() => expect(clientes).toHaveTextContent('ClientesClientes2 (2 aguardando aprovação)'));
      vi.stubGlobal('fetch', (await criarServidorDeTeste(undefined, { DB: undefined })).buscar);
      await renderizarNoPainel(tela);
      const semBanco = within(screen.getAllByRole('navigation', { name: 'Telas do painel' })[1]).getByRole('link', { name: /^ClientesClientes/ });
      await waitFor(() => expect(semBanco).toHaveTextContent(/^ClientesClientes$/));
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it('"Sair" encerra a sessão e leva para a entrada', async () => {
    const servidor = await criarServidorDeTeste();
    // O molde usa o cliente do navegador; aqui o fetch global é o do servidor de teste.
    vi.stubGlobal('fetch', servidor.buscar);
    await renderizarNoPainel(tela, { servidor });
    fireEvent.click(screen.getByRole('button', { name: 'Sair' }));
    await waitFor(() => expect(substituir).toHaveBeenCalledWith('/admin/entrar'));
    expect(servidor.cookie()).toBe('');
    vi.unstubAllGlobals();
  });

  it('"Sair" sem rede avisa que a sessão continua aberta, e não leva para a entrada', async () => {
    vi.stubGlobal('fetch', () => Promise.reject(new TypeError('Failed to fetch')));
    try {
      await renderizarNoPainel(tela);
      fireEvent.click(screen.getByRole('button', { name: 'Sair' }));
      expect(await screen.findByRole('alert')).toHaveTextContent('Não foi possível sair: confira a internet e tente de novo. Enquanto isso, a sessão continua aberta neste navegador.');
      expect(substituir).not.toHaveBeenCalled();
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it('"Sair" recusado pelo servidor mostra o que o servidor disse, e não manda conferir a internet', async () => {
    const recusa = { erro: 'origem-invalida', mensagem: 'Requisição de outra origem.' };
    vi.stubGlobal('fetch', async () => new Response(JSON.stringify(recusa), { status: 403, headers: { 'content-type': 'application/json' } }));
    try {
      await renderizarNoPainel(tela);
      fireEvent.click(screen.getByRole('button', { name: 'Sair' }));
      const alerta = await screen.findByRole('alert');
      expect(alerta).toHaveTextContent('Não foi possível sair: requisição de outra origem. Enquanto isso, a sessão continua aberta neste navegador.');
      expect(alerta).not.toHaveTextContent('internet');
      expect(substituir).not.toHaveBeenCalled();
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it('"Sair" recusado: a mensagem do servidor com sigla ou nome próprio no começo não perde a maiúscula', async () => {
    const recusa = { erro: 'x', mensagem: 'GitHub fora do ar.' };
    vi.stubGlobal('fetch', async () => new Response(JSON.stringify(recusa), { status: 502, headers: { 'content-type': 'application/json' } }));
    try {
      await renderizarNoPainel(tela);
      fireEvent.click(screen.getByRole('button', { name: 'Sair' }));
      expect(await screen.findByRole('alert')).toHaveTextContent('Não foi possível sair: GitHub fora do ar. Enquanto isso');
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it('tem o atalho para pular para o conteúdo', async () => {
    await renderizarNoPainel(tela);
    expect(screen.getByRole('link', { name: 'Pular para o conteúdo' })).toHaveAttribute('href', '#conteudo-do-painel');
    expect(document.getElementById('conteudo-do-painel')).toBeInTheDocument();
  });
});
