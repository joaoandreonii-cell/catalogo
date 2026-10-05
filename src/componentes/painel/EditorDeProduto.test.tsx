// @vitest-environment jsdom
import { act, fireEvent, screen, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { EditorDeProduto } from './EditorDeProduto';
import { renderizarNoPainel } from './teste-central';

let busca = 'id=coleira-teste';
vi.mock('next/navigation', () => ({ useSearchParams: () => new URLSearchParams(busca), useRouter: () => ({ push: vi.fn() }) }));

beforeEach(() => {
  busca = 'id=coleira-teste';
});

const produtoAtual = (central: Awaited<ReturnType<typeof renderizarNoPainel>>['central'], id = 'coleira-teste') => central.obter().conteudo!.produtos.find((p) => p.id === id)!;
const escrever = (rotulo: string | RegExp, valor: string) => fireEvent.change(screen.getByLabelText(rotulo), { target: { value: valor } });

describe('EditorDeProduto', () => {
  it('mostra o produto, o id que não muda e as seções', async () => {
    await renderizarNoPainel(<EditorDeProduto />);
    expect(screen.getByRole('heading', { level: 1, name: 'Coleira Teste' })).toBeInTheDocument();
    expect(screen.getByText(/Id: coleira-teste \(não muda\)/)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: '← Produtos' })).toHaveAttribute('href', '/admin');
    for (const nome of ['Básico', 'Ficha técnica', 'PDF', 'Revisão']) expect(screen.getByRole('heading', { level: 2, name: nome })).toBeInTheDocument();
  });

  it('produto que não existe: mensagem e volta para a lista', async () => {
    busca = 'id=nao-existe';
    await renderizarNoPainel(<EditorDeProduto />);
    expect(screen.getByRole('heading', { name: 'Produto não encontrado' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Voltar para os produtos' })).toHaveAttribute('href', '/admin');
    busca = '';
  });

  describe('básico', () => {
    it('o nome vai para o rascunho na hora, e o título e o contador acompanham', async () => {
      const { central } = await renderizarNoPainel(<EditorDeProduto />);
      escrever('Nome', 'Coleira Dupla de Polipropileno');
      expect(produtoAtual(central).nome).toBe('Coleira Dupla de Polipropileno');
      expect(screen.getByRole('heading', { level: 1, name: 'Coleira Dupla de Polipropileno' })).toBeInTheDocument();
      expect(screen.getByText('30/86')).toBeInTheDocument();
      expect(central.obter().alteracoes).toBe(1);
    });

    it('nome acima de 86 caracteres avisa que o PDF pode estourar a página, sem impedir', async () => {
      const { central } = await renderizarNoPainel(<EditorDeProduto />);
      escrever('Nome', 'a'.repeat(87));
      expect(screen.getByText('87/86 · acima de 86 o PDF pode estourar a página')).toBeInTheDocument();
      expect(produtoAtual(central).nome).toHaveLength(87);
    });

    it('o resumo para em 180 caracteres e conta', async () => {
      await renderizarNoPainel(<EditorDeProduto />);
      expect(screen.getByLabelText(/^Resumo/)).toHaveAttribute('maxLength', '180');
      escrever(/^Resumo/, 'a'.repeat(120));
      expect(screen.getByText('120/180')).toBeInTheDocument();
    });

    it('mudar a linha leva a categoria para a primeira da linha nova, e as categorias oferecidas são só as dela', async () => {
      const { central } = await renderizarNoPainel(<EditorDeProduto />);
      escrever('Linha', 'profissional');
      expect(produtoAtual(central)).toMatchObject({ linha: 'profissional', categoria: 'cintos-carpinteiro' });
      expect(within(screen.getByLabelText('Categoria')).getAllByRole('option').map((o) => o.textContent)).toEqual(['Cintos para Carpinteiro', 'Bainhas para Facão']);
      escrever('Categoria', 'bainhas');
      expect(produtoAtual(central).categoria).toBe('bainhas');
    });

    it('trocar a linha ou a categoria manda o produto para o fim da categoria nova (não fica empatado com quem já estava lá)', async () => {
      const { central } = await renderizarNoPainel(<EditorDeProduto />);
      escrever('Linha', 'profissional');
      expect(produtoAtual(central)).toMatchObject({ categoria: 'cintos-carpinteiro', ordem: 20 });
      escrever('Categoria', 'bainhas');
      expect(produtoAtual(central)).toMatchObject({ categoria: 'bainhas', ordem: 20 });
    });

    it('a linha "em breve", sem categorias, não é oferecida', async () => {
      await renderizarNoPainel(<EditorDeProduto />);
      expect(within(screen.getByLabelText('Linha')).getAllByRole('option').map((o) => o.textContent)).toEqual(['Linha Profissional', 'Linha Pet']);
    });

    it('REF geral vazia vira null; com número, vira texto', async () => {
      const { central } = await renderizarNoPainel(<EditorDeProduto />);
      escrever(/^REF geral/, '1999');
      expect(produtoAtual(central).ref).toBe('1999');
      escrever(/^REF geral/, '   ');
      expect(produtoAtual(central).ref).toBeNull();
    });

    it('ativo liga e desliga; a descrição aceita parágrafos', async () => {
      const { central } = await renderizarNoPainel(<EditorDeProduto />);
      fireEvent.click(screen.getByLabelText(/Produto ativo/));
      expect(produtoAtual(central).ativo).toBe(false);
      escrever(/^Descrição/, 'Primeiro parágrafo.\n\nSegundo parágrafo.');
      expect(produtoAtual(central).descricao).toBe('Primeiro parágrafo.\n\nSegundo parágrafo.');
    });

    it('duas edições seguidas, no mesmo instante, não se perdem', async () => {
      const { central } = await renderizarNoPainel(<EditorDeProduto />);
      act(() => {
        fireEvent.change(screen.getByLabelText('Nome'), { target: { value: 'Novo nome' } });
        fireEvent.change(screen.getByLabelText(/^Resumo/), { target: { value: 'Novo resumo' } });
      });
      expect(produtoAtual(central)).toMatchObject({ nome: 'Novo nome', resumo: 'Novo resumo' });
    });

    it('voltar ao valor publicado tira o produto das alterações', async () => {
      const { central } = await renderizarNoPainel(<EditorDeProduto />);
      escrever('Nome', 'Outro');
      expect(central.obter().alteracoes).toBe(1);
      escrever('Nome', 'Coleira Teste');
      expect(central.obter().alteracoes).toBe(0);
    });
  });

  describe('ficha técnica', () => {
    it('mostra os itens do produto, com rótulo e valor', async () => {
      await renderizarNoPainel(<EditorDeProduto />);
      expect(screen.getByLabelText('Rótulo do item 1')).toHaveValue('Material');
      expect(screen.getByLabelText('Valor do item 3')).toHaveValue('Natural');
    });

    it('adiciona um item, edita e remove', async () => {
      const { central } = await renderizarNoPainel(<EditorDeProduto />);
      fireEvent.click(screen.getByRole('button', { name: 'Adicionar item' }));
      expect(produtoAtual(central).ficha).toHaveLength(4);
      escrever('Rótulo do item 4', 'Largura');
      escrever('Valor do item 4', '25 mm');
      expect(produtoAtual(central).ficha[3]).toEqual({ rotulo: 'Largura', valor: '25 mm' });
      fireEvent.click(screen.getByRole('button', { name: 'Remover o item 1 da ficha' }));
      expect(produtoAtual(central).ficha.map((i) => i.rotulo)).toEqual(['Destorcedor', 'Cor', 'Largura']);
      expect(screen.getAllByLabelText(/^Rótulo do item/)).toHaveLength(3);
    });

    it('sobe e desce itens, e o foco acompanha o item (não fica no lugar)', async () => {
      const { central } = await renderizarNoPainel(<EditorDeProduto />);
      const descer = screen.getByRole('button', { name: 'Descer o item 1 da ficha' });
      descer.focus();
      fireEvent.click(descer);
      expect(produtoAtual(central).ficha.map((i) => i.rotulo)).toEqual(['Destorcedor', 'Material', 'Cor']);
      expect(document.activeElement).toBe(descer);
      expect(descer).toHaveAccessibleName('Descer o item 2 da ficha');
      expect(screen.getByLabelText('Rótulo do item 2')).toHaveValue('Material');
      fireEvent.click(screen.getByRole('button', { name: 'Subir o item 3 da ficha' }));
      expect(produtoAtual(central).ficha.map((i) => i.rotulo)).toEqual(['Destorcedor', 'Cor', 'Material']);
    });

    it('as pontas não se movem', async () => {
      await renderizarNoPainel(<EditorDeProduto />);
      expect(screen.getByRole('button', { name: 'Subir o item 1 da ficha' })).toHaveAttribute('aria-disabled', 'true');
      expect(screen.getByRole('button', { name: 'Descer o item 3 da ficha' })).toHaveAttribute('aria-disabled', 'true');
    });

    it('o item que chega a uma ponta mantém o foco no botão (que passa a avisar "indisponível") e o clique nas pontas não faz nada', async () => {
      const { central } = await renderizarNoPainel(<EditorDeProduto />);
      const descer = screen.getByRole('button', { name: 'Descer o item 1 da ficha' });
      descer.focus();
      fireEvent.click(descer);
      fireEvent.click(screen.getByRole('button', { name: 'Descer o item 2 da ficha' }));
      expect(produtoAtual(central).ficha.map((i) => i.rotulo)).toEqual(['Destorcedor', 'Cor', 'Material']);
      const naPonta = screen.getByRole('button', { name: 'Descer o item 3 da ficha' });
      expect(naPonta).toBe(descer);
      expect(document.activeElement).toBe(descer);
      expect(naPonta).toHaveAttribute('aria-disabled', 'true');
      fireEvent.click(naPonta);
      expect(produtoAtual(central).ficha.map((i) => i.rotulo)).toEqual(['Destorcedor', 'Cor', 'Material']);
      expect(document.activeElement).toBe(descer);
    });

    it('valor de ficha acima do limite da meia página avisa', async () => {
      await renderizarNoPainel(<EditorDeProduto />);
      escrever('Valor do item 1', 'x'.repeat(60));
      expect(screen.getByText('60/59 · acima de 59 o PDF pode estourar a página')).toBeInTheDocument();
    });

    it('sem itens, sugere um exemplo', async () => {
      busca = 'id=cinto-teste';
      const { central } = await renderizarNoPainel(<EditorDeProduto />);
      for (let i = 3; i >= 1; i -= 1) fireEvent.click(screen.getByRole('button', { name: `Remover o item ${i} da ficha` }));
      expect(produtoAtual(central, 'cinto-teste').ficha).toEqual([]);
      expect(screen.getByText(/Nenhum item ainda/)).toBeInTheDocument();
    });
  });

  describe('PDF', () => {
    it('"Página inteira no PDF" liga e desliga, com o texto de ajuda e o que o PDF faz hoje', async () => {
      const { central } = await renderizarNoPainel(<EditorDeProduto />);
      expect(screen.getByText(/mais de 14 valores no eixo principal ou mais de 6 itens de ficha técnica/)).toBeInTheDocument();
      expect(screen.getByText('Neste produto, o PDF usa meia página.')).toBeInTheDocument();
      fireEvent.click(screen.getByLabelText('Página inteira no PDF'));
      expect(produtoAtual(central).pdfPaginaInteira).toBe(true);
      expect(screen.getByText('Neste produto, o PDF usa a página inteira.')).toBeInTheDocument();
    });

    it('lista o que pode estourar a página', async () => {
      await renderizarNoPainel(<EditorDeProduto />);
      escrever('Nome', 'a'.repeat(100));
      const aviso = screen.getByText('O nome tem 100 caracteres. Acima de 86, o PDF pode estourar a página.');
      // Um item de uma lista de verdade (a `ul` sem `role`), dentro da região ao vivo.
      expect(aviso.tagName).toBe('LI');
      expect(aviso.closest('ul')).not.toHaveAttribute('role');
      expect(aviso.closest('[role="status"]')).not.toBeNull();
    });
  });

  describe('revisão', () => {
    it('mostra os marcadores do produto e deixa desmarcar e marcar, na ordem de sempre', async () => {
      busca = 'id=bainha-teste';
      const { central } = await renderizarNoPainel(<EditorDeProduto />);
      const revisao = within(screen.getByRole('region', { name: 'Revisão' }));
      fireEvent.click(revisao.getByLabelText('Fotos'));
      fireEvent.click(revisao.getByLabelText('Cores'));
      expect(produtoAtual(central, 'bainha-teste').revisar).toEqual(['cores', 'fotos']);
      fireEvent.click(revisao.getByLabelText('Cores'));
      fireEvent.click(revisao.getByLabelText('Grade'));
      expect(produtoAtual(central, 'bainha-teste').revisar).toEqual(['grade', 'fotos']);
      fireEvent.click(revisao.getByLabelText('Grade'));
      fireEvent.click(revisao.getByLabelText('Fotos'));
      expect(produtoAtual(central, 'bainha-teste').revisar).toEqual([]);
      expect(central.obter().alteracoes).toBe(0);
    });
  });
});
