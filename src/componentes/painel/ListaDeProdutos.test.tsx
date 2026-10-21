// @vitest-environment jsdom
import { act, fireEvent, screen, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { arquivosDeConteudo } from '@/lib/api/teste-github';
import { conteudoExemplo, produtoExemplo } from '@/lib/conteudo/exemplo';
import { definirProduto } from '@/lib/painel/rascunho';
import { criarServidorDeTeste } from '@/lib/painel/teste-painel';
import { ListaDeProdutos } from './ListaDeProdutos';
import { renderizarNoPainel } from './teste-central';

const empurrar = vi.fn();
vi.mock('next/navigation', () => ({ useRouter: () => ({ push: empurrar }), usePathname: () => '/admin' }));

beforeEach(() => empurrar.mockClear());

/** O conteúdo de exemplo com três coleiras (ordens 10, 20 e 30) na categoria "coleiras", para poder reordenar. */
async function servidorComColeiras() {
  const c = conteudoExemplo();
  c.produtos = c.produtos.filter((p) => p.id !== 'coleira-teste');
  for (const [i, nome] of ['Alfa', 'Beta', 'Gama'].entries()) {
    c.produtos.push(produtoExemplo({ id: `coleira-${nome.toLowerCase()}`, nome: `Coleira ${nome}`, ordem: (i + 1) * 10, ref: String(700 + i), fotos: [{ arquivo: `coleira-${nome.toLowerCase()}-aaaa000${i}.jpg`, alt: nome, pontos: [] }] }));
  }
  return criarServidorDeTeste(arquivosDeConteudo(c));
}

const nomesNaTela = () => screen.getAllByRole('link').filter((l) => l.getAttribute('href')?.startsWith('/admin/produto?id=')).map((l) => l.textContent);

describe('ListaDeProdutos', () => {
  it('lista os produtos por linha e categoria, com a REF e o link do editor', async () => {
    await renderizarNoPainel(<ListaDeProdutos />);
    expect(screen.getByRole('heading', { name: 'Produtos' })).toBeInTheDocument();
    expect(screen.getByText('3 produtos')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: /Linha Profissional.*Cintos para Carpinteiro/ })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: /Linha Pet.*Coleiras/ })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Coleira Teste' })).toHaveAttribute('href', '/admin/produto?id=coleira-teste');
    expect(screen.getByText('REFS. 1593 · 1594 · 1595')).toBeInTheDocument();
    expect(screen.getByText('REF. 1727')).toBeInTheDocument();
  });

  it('marca o que está inativo, o que foi alterado, o que é novo e o que está a revisar', async () => {
    const c = conteudoExemplo();
    c.produtos[1].revisar = ['cores', 'medidas'];
    c.produtos[1].ativo = false;
    const { central } = await renderizarNoPainel(<ListaDeProdutos />, { servidor: await criarServidorDeTeste(arquivosDeConteudo(c)) });
    const linhaDaBainha = screen.getByRole('link', { name: 'Bainha Teste' }).closest('li')!;
    expect(within(linhaDaBainha).getByText('Inativo', { selector: 'span.border' })).toBeInTheDocument();
    expect(within(linhaDaBainha).getByText('A revisar')).toHaveAttribute('title', 'A revisar: cores, medidas');
    const coleira = central.obter().base!.conteudo.produtos.find((p) => p.id === 'coleira-teste')!;
    act(() => {
      central.editar((r, base) => definirProduto(r, base, { ...coleira, nome: 'Coleira Mudada' }));
      central.editar((r, base) => definirProduto(r, base, produtoExemplo({ id: 'guia-nova', nome: 'Guia Nova', fotos: [{ arquivo: 'guia-nova-1a2b3c4d.jpg', alt: 'x', pontos: [] }] })));
    });
    expect(within(screen.getByRole('link', { name: 'Coleira Mudada' }).closest('li')!).getByText('Alterado')).toBeInTheDocument();
    expect(within(screen.getByRole('link', { name: 'Guia Nova' }).closest('li')!).getByText('Novo')).toBeInTheDocument();
  });

  describe('busca e filtros', () => {
    it('a busca ignora acento e maiúscula, e diz quando não acha nada', async () => {
      await renderizarNoPainel(<ListaDeProdutos />);
      fireEvent.change(screen.getByLabelText('Buscar por nome, REF ou ficha'), { target: { value: 'CÍNTO' } });
      expect(nomesNaTela()).toEqual(['Cinto Teste']);
      fireEvent.change(screen.getByLabelText('Buscar por nome, REF ou ficha'), { target: { value: 'cinto' } });
      expect(nomesNaTela()).toEqual(['Cinto Teste']);
      fireEvent.change(screen.getByLabelText('Buscar por nome, REF ou ficha'), { target: { value: '1595' } });
      expect(nomesNaTela()).toEqual(['Coleira Teste']);
      fireEvent.change(screen.getByLabelText('Buscar por nome, REF ou ficha'), { target: { value: 'zzz' } });
      expect(screen.getByRole('status')).toHaveTextContent('Nenhum produto encontrado.');
    });

    it('filtra por linha, e a categoria só oferece as da linha', async () => {
      await renderizarNoPainel(<ListaDeProdutos />);
      fireEvent.change(screen.getByLabelText('Linha', { selector: '#filtro-linha' }), { target: { value: 'pet' } });
      expect(nomesNaTela()).toEqual(['Coleira Teste']);
      const opcoes = within(screen.getByLabelText('Categoria', { selector: '#filtro-categoria' })).getAllByRole('option').map((o) => o.textContent);
      expect(opcoes).toEqual(['Todas', 'Coleiras']);
      fireEvent.change(screen.getByLabelText('Linha', { selector: '#filtro-linha' }), { target: { value: '' } });
      fireEvent.change(screen.getByLabelText('Categoria', { selector: '#filtro-categoria' }), { target: { value: 'bainhas' } });
      expect(nomesNaTela()).toEqual(['Bainha Teste']);
    });

    it('com filtro, não deixa reordenar e explica', async () => {
      await renderizarNoPainel(<ListaDeProdutos />);
      fireEvent.change(screen.getByLabelText('Buscar por nome, REF ou ficha'), { target: { value: 'coleira' } });
      expect(screen.getByText('Para reordenar, limpe a busca e os filtros.')).toBeInTheDocument();
      expect(screen.getByRole('button', { name: 'Subir Coleira Teste' })).toBeDisabled();
    });
  });

  it('o botão "Ativo" liga e desliga o produto no rascunho', async () => {
    const { central } = await renderizarNoPainel(<ListaDeProdutos />);
    const botao = screen.getByRole('switch', { name: 'Ativo: Bainha Teste' });
    expect(botao).toHaveAttribute('aria-checked', 'true');
    fireEvent.click(botao);
    expect(screen.getByRole('switch', { name: 'Ativo: Bainha Teste' })).toHaveAttribute('aria-checked', 'false');
    expect(central.obter().conteudo?.produtos.find((p) => p.id === 'bainha-teste')?.ativo).toBe(false);
    expect(central.obter().alteracoes).toBe(1);
    fireEvent.click(screen.getByRole('switch', { name: 'Ativo: Bainha Teste' }));
    expect(central.obter().alteracoes).toBe(0);
  });

  it('o interruptor sempre diz "Ativo" na tela, como no nome dele: ligado ou desligado é o aria-checked (e o selo "Inativo" da linha)', async () => {
    await renderizarNoPainel(<ListaDeProdutos />);
    const botao = screen.getByRole('switch', { name: 'Ativo: Bainha Teste' });
    fireEvent.click(botao);
    expect(botao).toHaveAttribute('aria-checked', 'false');
    expect(botao).toHaveTextContent(/^Ativo$/);
  });

  describe('ordem', () => {
    it('"Descer" e "Subir" trocam a posição com o vizinho, e as pontas ficam desabilitadas', async () => {
      const { central } = await renderizarNoPainel(<ListaDeProdutos />, { servidor: await servidorComColeiras() });
      const coleiras = () => nomesNaTela().filter((n) => n?.startsWith('Coleira'));
      expect(coleiras()).toEqual(['Coleira Alfa', 'Coleira Beta', 'Coleira Gama']);
      expect(screen.getByRole('button', { name: 'Subir Coleira Alfa' })).toHaveAttribute('aria-disabled', 'true');
      expect(screen.getByRole('button', { name: 'Descer Coleira Gama' })).toHaveAttribute('aria-disabled', 'true');
      fireEvent.click(screen.getByRole('button', { name: 'Descer Coleira Alfa' }));
      expect(coleiras()).toEqual(['Coleira Beta', 'Coleira Alfa', 'Coleira Gama']);
      expect(central.obter().alteracoes).toBe(2);
      fireEvent.click(screen.getByRole('button', { name: 'Subir Coleira Alfa' }));
      expect(coleiras()).toEqual(['Coleira Alfa', 'Coleira Beta', 'Coleira Gama']);
      expect(central.obter().alteracoes).toBe(0);
    });
  });

  it('"Duplicar" cria uma cópia inativa e abre o editor dela', async () => {
    const { central } = await renderizarNoPainel(<ListaDeProdutos />);
    fireEvent.click(within(screen.getByRole('link', { name: 'Bainha Teste' }).closest('li')!).getByRole('button', { name: 'Duplicar' }));
    expect(empurrar).toHaveBeenCalledWith('/admin/produto?id=bainha-teste-copia');
    const copia = central.obter().conteudo?.produtos.find((p) => p.id === 'bainha-teste-copia');
    expect(copia).toMatchObject({ nome: 'Bainha Teste (cópia)', ativo: false, categoria: 'bainhas' });
  });

  describe('excluir', () => {
    const excluir = (nome: string) => fireEvent.click(within(screen.getByRole('link', { name: nome }).closest('li')!).getByRole('button', { name: 'Excluir' }));

    it('pede confirmação, mostra as fotos que saem junto e só então tira o produto', async () => {
      const { central } = await renderizarNoPainel(<ListaDeProdutos />);
      excluir('Bainha Teste');
      const dialogo = screen.getByRole('dialog', { name: 'Excluir "Bainha Teste"?' });
      expect(within(dialogo).getByText('Esta foto será apagada junto:')).toBeInTheDocument();
      expect(within(dialogo).getByRole('img', { name: 'Foto bainha-teste-22222222.jpg' })).toBeInTheDocument();
      expect(central.obter().alteracoes).toBe(0);
      fireEvent.click(within(dialogo).getByRole('button', { name: 'Excluir produto' }));
      expect(central.obter().conteudo?.produtos.map((p) => p.id)).not.toContain('bainha-teste');
      expect(central.obter().alteracoes).toBe(2);
      expect(screen.queryByRole('link', { name: 'Bainha Teste' })).toBeNull();
    });

    it('cancelar não exclui', async () => {
      const { central } = await renderizarNoPainel(<ListaDeProdutos />);
      excluir('Bainha Teste');
      fireEvent.click(within(screen.getByRole('dialog', { name: 'Excluir "Bainha Teste"?' })).getByRole('button', { name: 'Cancelar' }));
      expect(central.obter().alteracoes).toBe(0);
      expect(screen.getByRole('link', { name: 'Bainha Teste' })).toBeInTheDocument();
    });

    it('o produto em destaque da página inicial não pode ser excluído: o diálogo explica e leva às configurações', async () => {
      const { central } = await renderizarNoPainel(<ListaDeProdutos />);
      excluir('Cinto Teste');
      const dialogo = screen.getByRole('dialog', { name: 'Não dá para excluir este produto' });
      expect(within(dialogo).getByText(/produto em destaque da página inicial/)).toBeInTheDocument();
      expect(screen.queryByRole('dialog', { name: /Excluir "Cinto Teste"/ })).toBeNull();
      fireEvent.click(within(dialogo).getByRole('button', { name: 'Ir para as configurações' }));
      expect(empurrar).toHaveBeenCalledWith('/admin/configuracoes');
      expect(central.obter().alteracoes).toBe(0);
    });

    it('uma foto que outro produto ainda usa não é apagada, e o diálogo diz', async () => {
      const c = conteudoExemplo();
      c.produtos[1].fotos.push({ arquivo: 'coleira-teste-0a1b2c3d.jpg', alt: 'Compartilhada', pontos: [] });
      const { central } = await renderizarNoPainel(<ListaDeProdutos />, { servidor: await criarServidorDeTeste(arquivosDeConteudo(c)) });
      excluir('Coleira Teste');
      const dialogo = screen.getByRole('dialog', { name: 'Excluir "Coleira Teste"?' });
      expect(within(dialogo).getByText('1 foto continua no catálogo, porque outra parte dele a usa.')).toBeInTheDocument();
      fireEvent.click(within(dialogo).getByRole('button', { name: 'Excluir produto' }));
      expect(central.obter().alteracoes).toBe(1);
    });
  });

  describe('novo produto', () => {
    it('só cria com nome, linha e categoria (a categoria depende da linha) e abre o editor', async () => {
      const { central } = await renderizarNoPainel(<ListaDeProdutos />);
      fireEvent.click(screen.getByRole('button', { name: 'Novo produto' }));
      const dialogo = screen.getByRole('dialog', { name: 'Novo produto' });
      expect(within(dialogo).getByLabelText('Categoria')).toBeDisabled();
      fireEvent.click(within(dialogo).getByRole('button', { name: 'Criar produto' }));
      expect(within(dialogo).getByRole('alert')).toHaveTextContent('Preencha o nome e escolha a linha e a categoria.');
      expect(empurrar).not.toHaveBeenCalled();

      fireEvent.change(within(dialogo).getByLabelText('Nome do produto'), { target: { value: 'Guia Reforçada' } });
      fireEvent.change(within(dialogo).getByLabelText('Linha'), { target: { value: 'pet' } });
      expect(within(dialogo).getAllByRole('option').map((o) => o.textContent)).toContain('Coleiras');
      expect(within(dialogo).getAllByRole('option').map((o) => o.textContent)).not.toContain('Bainhas para Facão');
      fireEvent.change(within(dialogo).getByLabelText('Categoria'), { target: { value: 'coleiras' } });
      fireEvent.click(within(dialogo).getByRole('button', { name: 'Criar produto' }));

      expect(empurrar).toHaveBeenCalledWith('/admin/produto?id=guia-reforcada');
      expect(central.obter().conteudo?.produtos.find((p) => p.id === 'guia-reforcada')).toMatchObject({ nome: 'Guia Reforçada', linha: 'pet', categoria: 'coleiras', ordem: 20, ativo: true });
      expect(central.obter().alteracoes).toBe(1);
    });

    it('a linha "em breve", sem categorias, não aparece para escolher', async () => {
      await renderizarNoPainel(<ListaDeProdutos />);
      fireEvent.click(screen.getByRole('button', { name: 'Novo produto' }));
      const opcoes = within(screen.getByRole('dialog', { name: 'Novo produto' }).querySelector('#novo-linha') as HTMLElement).getAllByRole('option').map((o) => o.textContent);
      expect(opcoes).toEqual(['Escolha a linha', 'Linha Profissional', 'Linha Pet']);
    });
  });
});
