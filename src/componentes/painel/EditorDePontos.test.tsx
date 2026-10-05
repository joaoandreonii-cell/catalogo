// @vitest-environment jsdom
import { fireEvent, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { EditorDeProduto } from './EditorDeProduto';
import { renderizarNoPainel } from './teste-central';

let busca = 'id=coleira-teste';
vi.mock('next/navigation', () => ({ useSearchParams: () => new URLSearchParams(busca), useRouter: () => ({ push: vi.fn() }) }));

/** A foto ocupa 200 × 100 px, a partir de (10, 20): 1 px de largura = 0,5%, 1 px de altura = 1%. */
const CAIXA = { left: 10, top: 20, width: 200, height: 100, right: 210, bottom: 120, x: 10, y: 20, toJSON: () => ({}) } as DOMRect;

beforeEach(() => {
  busca = 'id=coleira-teste';
  vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockReturnValue(CAIXA);
});
afterEach(() => vi.restoreAllMocks());

async function abrir(id = 'coleira-teste') {
  busca = `id=${id}`;
  const painel = await renderizarNoPainel(<EditorDeProduto />);
  const detalhes = document.querySelector('details') as HTMLDetailsElement;
  detalhes.open = true;
  const pontos = () => painel.central.obter().conteudo!.produtos.find((p) => p.id === id)!.fotos[0].pontos;
  const foto = () => screen.getByRole('img', { name: /^Foto para marcar os pontos/ });
  const tocar = (x: number, y: number) => fireEvent.click(foto(), { clientX: x, clientY: y });
  return { ...painel, pontos, foto, tocar, detalhes };
}

describe('EditorDePontos (spec §9.4)', () => {
  it('foto recém-publicada que o site ainda não gerou: em vez da foto quebrada, o editor explica, e os pontos seguem editáveis pelos campos', async () => {
    const { foto, detalhes } = await abrir('cinto-teste');
    fireEvent.error(foto());
    expect(within(detalhes).queryByRole('img', { name: /^Foto para marcar os pontos/ })).toBeNull();
    expect(within(detalhes).queryByRole('button', { name: /^Ponto A:/ })).toBeNull();
    expect(
      within(detalhes).getByText('A foto ainda está sendo preparada pelo site, o que leva alguns minutos depois de publicar. Até ela aparecer, ajuste os pontos pelos campos de posição.'),
    ).toBeInTheDocument();
    expect(within(detalhes).getByLabelText('Legenda do ponto A')).toHaveValue('Porta-pregos');
  });

  it('mostra quantos pontos a foto tem, e os pontos que já existem, na posição certa', async () => {
    const { detalhes } = await abrir('cinto-teste');
    expect(within(detalhes).getByText('Pontos de anatomia (1/6)')).toBeInTheDocument();
    const marcador = within(detalhes).getByRole('button', { name: 'Ponto A: Porta-pregos, em 50% × 50%' });
    expect(marcador).toHaveStyle({ left: '50%', top: '50%' });
    expect(within(detalhes).getByLabelText('Legenda do ponto A')).toHaveValue('Porta-pregos');
  });

  it('tocar na foto cria um ponto na posição, e leva o foco para a legenda', async () => {
    const { tocar, pontos } = await abrir();
    tocar(110, 70);
    expect(pontos()).toEqual([{ x: 50, y: 50, texto: '' }]);
    expect(screen.getByLabelText('Legenda do ponto A')).toHaveFocus();
    expect(screen.getByText('Pontos de anatomia (1/6)')).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText('Legenda do ponto A'), { target: { value: 'Fivela e argola de metal' } });
    expect(pontos()[0].texto).toBe('Fivela e argola de metal');
    tocar(10, 20);
    expect(pontos()[1]).toEqual({ x: 0, y: 0, texto: '' });
    expect(screen.getByLabelText('Legenda do ponto B')).toHaveFocus();
  });

  it('no máximo 6 pontos: depois disso avisa e não cria mais', async () => {
    const { tocar, pontos } = await abrir();
    for (let i = 0; i < 6; i += 1) tocar(20 + i * 10, 40);
    expect(pontos()).toHaveLength(6);
    // Os contadores dos campos do editor também têm uma região ao vivo (vazia): por isso a busca é pelo texto.
    expect(screen.getByText('Esta foto já tem os 6 pontos permitidos. Remova um para criar outro.')).toHaveAttribute('role', 'status');
    tocar(100, 60);
    expect(pontos()).toHaveLength(6);
  });

  it('arrastar um ponto o move (em % da foto, sem sair dela); soltar encerra o arrasto', async () => {
    const { tocar, pontos } = await abrir();
    tocar(110, 70);
    const marcador = screen.getByRole('button', { name: /^Ponto A/ });
    fireEvent.pointerDown(marcador, { pointerId: 1, clientX: 110, clientY: 70 });
    fireEvent.pointerMove(marcador, { pointerId: 1, clientX: 60, clientY: 40 });
    expect(pontos()[0]).toMatchObject({ x: 25, y: 20 });
    fireEvent.pointerMove(marcador, { pointerId: 1, clientX: 900, clientY: -50 });
    expect(pontos()[0]).toMatchObject({ x: 100, y: 0 });
    fireEvent.pointerUp(marcador, { pointerId: 1 });
    fireEvent.pointerMove(marcador, { pointerId: 1, clientX: 110, clientY: 70 });
    expect(pontos()[0]).toMatchObject({ x: 100, y: 0 });
  });

  it('mover o mouse sem apertar não move nada', async () => {
    const { tocar, pontos } = await abrir();
    tocar(110, 70);
    fireEvent.pointerMove(screen.getByRole('button', { name: /^Ponto A/ }), { pointerId: 1, clientX: 60, clientY: 40 });
    expect(pontos()[0]).toMatchObject({ x: 50, y: 50 });
  });

  it('com o teclado: setas movem 1%, Shift+seta 5%, Delete remove', async () => {
    const { tocar, pontos } = await abrir();
    tocar(110, 70);
    const marcador = screen.getByRole('button', { name: /^Ponto A/ });
    fireEvent.keyDown(marcador, { key: 'ArrowRight' });
    fireEvent.keyDown(marcador, { key: 'ArrowDown', shiftKey: true });
    expect(pontos()[0]).toMatchObject({ x: 51, y: 55 });
    fireEvent.keyDown(marcador, { key: 'ArrowLeft', shiftKey: true });
    fireEvent.keyDown(marcador, { key: 'ArrowUp' });
    expect(pontos()[0]).toMatchObject({ x: 46, y: 54 });
    fireEvent.keyDown(marcador, { key: 'Enter' });
    expect(pontos()[0]).toMatchObject({ x: 46, y: 54 });
    fireEvent.keyDown(marcador, { key: 'Delete' });
    expect(pontos()).toEqual([]);
  });

  it('os campos de posição (alternativa a arrastar) mudam o ponto e não passam de 0–100', async () => {
    const { tocar, pontos } = await abrir();
    tocar(110, 70);
    fireEvent.change(screen.getByLabelText('Horizontal do ponto A (%)'), { target: { value: '12.5' } });
    fireEvent.change(screen.getByLabelText('Vertical do ponto A (%)'), { target: { value: '140' } });
    expect(pontos()[0]).toMatchObject({ x: 12.5, y: 100 });
  });

  it('"Remover" tira o ponto, e as letras dos outros se ajustam', async () => {
    const { tocar, pontos } = await abrir();
    tocar(30, 40);
    tocar(60, 50);
    fireEvent.change(screen.getByLabelText('Legenda do ponto B'), { target: { value: 'Argola' } });
    fireEvent.click(screen.getByRole('button', { name: 'Remover o ponto A' }));
    expect(pontos()).toEqual([{ x: 25, y: 30, texto: 'Argola' }]);
    expect(screen.getByLabelText('Legenda do ponto A')).toHaveValue('Argola');
    expect(screen.queryByLabelText('Legenda do ponto B')).toBeNull();
  });

  it('um ponto sem legenda é lembrado no nome do botão, e a validação da publicação o cobra', async () => {
    const { tocar, central } = await abrir();
    tocar(110, 70);
    expect(screen.getByRole('button', { name: 'Ponto A: sem legenda, em 50% × 50%' })).toBeInTheDocument();
    const { validarTrabalho } = await import('@/lib/painel/validar');
    expect(validarTrabalho(central.obter().base!, central.obter().rascunho!).map((p) => p.mensagem)).toContain('Fotos, foto 1, pontos, ponto 1, legenda: Campo obrigatório');
  });
});
