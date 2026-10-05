// @vitest-environment jsdom
import { fireEvent, screen, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { EditorDeProduto } from './EditorDeProduto';
import { renderizarNoPainel } from './teste-central';

let busca = 'id=coleira-teste';
vi.mock('next/navigation', () => ({ useSearchParams: () => new URLSearchParams(busca), useRouter: () => ({ push: vi.fn() }) }));

beforeEach(() => {
  busca = 'id=coleira-teste';
});

const regiao = (nome: string) => within(screen.getByRole('region', { name: nome }));
const remover = (dentro: ReturnType<typeof regiao>, nome: string) => fireEvent.click(dentro.getByRole('button', { name: nome }));

describe('o foco depois de "Remover" vai para um lugar que faz sentido, e não para o começo da página', () => {
  it('ficha técnica: o "Remover" do item que ocupou o lugar; do último, o do anterior; com a lista vazia, "Adicionar item"', async () => {
    await renderizarNoPainel(<EditorDeProduto />);
    const ficha = regiao('Ficha técnica');
    remover(ficha, 'Remover o item 1 da ficha');
    expect(ficha.getByRole('button', { name: 'Remover o item 1 da ficha' })).toHaveFocus();
    remover(ficha, 'Remover o item 2 da ficha');
    expect(ficha.getByRole('button', { name: 'Remover o item 1 da ficha' })).toHaveFocus();
    remover(ficha, 'Remover o item 1 da ficha');
    expect(ficha.getByRole('button', { name: 'Adicionar item' })).toHaveFocus();
  });

  it('valores do eixo principal: o "Remover" do vizinho; com o eixo vazio, o campo do valor novo', async () => {
    await renderizarNoPainel(<EditorDeProduto />);
    const principal = regiao('2. Eixo principal (as linhas da tabela)');
    remover(principal, 'Remover o valor 2 do eixo principal');
    expect(principal.getByRole('button', { name: 'Remover o valor 2 do eixo principal' })).toHaveFocus();
    remover(principal, 'Remover o valor 2 do eixo principal');
    expect(principal.getByRole('button', { name: 'Remover o valor 1 do eixo principal' })).toHaveFocus();
    remover(principal, 'Remover o valor 1 do eixo principal');
    expect(principal.getByLabelText('Novo valor do eixo principal')).toHaveFocus();
  });

  it('valores do eixo de cores: com o eixo vazio, a primeira caixa da paleta (não há campo de valor novo)', async () => {
    await renderizarNoPainel(<EditorDeProduto />);
    const secundario = regiao('3. Eixo secundário (as colunas da tabela)');
    remover(secundario, 'Remover o valor 1 do eixo secundário');
    expect(secundario.getByRole('button', { name: 'Remover o valor 1 do eixo secundário' })).toHaveFocus();
    remover(secundario, 'Remover o valor 1 do eixo secundário');
    expect(secundario.getByRole('checkbox', { name: 'Preto' })).toHaveFocus();
  });

  it('desmarcar uma cor do eixo secundário não tira o foco da caixa que a pessoa acabou de usar', async () => {
    await renderizarNoPainel(<EditorDeProduto />);
    const secundario = regiao('3. Eixo secundário (as colunas da tabela)');
    const preto = secundario.getByRole('checkbox', { name: 'Preto' });
    preto.focus();
    fireEvent.click(preto);
    expect(preto).not.toBeChecked();
    expect(preto).toHaveFocus();
  });

  it('fotos: com a lista vazia, o botão de escolher fotos', async () => {
    await renderizarNoPainel(<EditorDeProduto />);
    const fotos = regiao('Fotos');
    remover(fotos, 'Remover a foto 1');
    expect(fotos.getByLabelText('Escolher fotos')).toHaveFocus();
  });

  it('pontos de anatomia: sem pontos, o resumo "Pontos de anatomia (0/6)", que abre e fecha o editor', async () => {
    busca = 'id=cinto-teste';
    await renderizarNoPainel(<EditorDeProduto />);
    const fotos = regiao('Fotos');
    remover(fotos, 'Remover o ponto A');
    expect(fotos.getByText('Pontos de anatomia (0/6)')).toHaveFocus();
  });
});
