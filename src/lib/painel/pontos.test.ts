import { describe, expect, it } from 'vitest';
import { esquemaFoto, type Ponto } from '../conteudo/esquemas';
import {
  adicionarPonto,
  coordenada,
  LIMITE_DE_PONTOS,
  moverPonto,
  moverPontoPorPasso,
  passoDaSeta,
  posicaoNaFoto,
  removerPonto,
  textoDoPonto,
} from './pontos';

const caixa = { left: 100, top: 50, width: 400, height: 200 };
const ponto = (x: number, y: number, texto = 'Fivela'): Ponto => ({ x, y, texto });

describe('coordenada', () => {
  it('limita a 0–100 e a uma casa decimal', () => {
    expect(coordenada(-5)).toBe(0);
    expect(coordenada(120)).toBe(100);
    expect(coordenada(33.333)).toBe(33.3);
    expect(coordenada(6)).toBe(6);
  });

  it('o que não é número vira 0', () => {
    expect(coordenada(Number.NaN)).toBe(0);
    expect(coordenada(Number.POSITIVE_INFINITY)).toBe(0);
  });
});

describe('posicaoNaFoto', () => {
  it('converte o toque em % da foto', () => {
    expect(posicaoNaFoto(caixa, 300, 150)).toEqual({ x: 50, y: 50 });
    expect(posicaoNaFoto(caixa, 100, 50)).toEqual({ x: 0, y: 0 });
    expect(posicaoNaFoto(caixa, 500, 250)).toEqual({ x: 100, y: 100 });
    expect(posicaoNaFoto(caixa, 130, 70)).toEqual({ x: 7.5, y: 10 });
  });

  it('fora da foto, vai para a borda mais próxima', () => {
    expect(posicaoNaFoto(caixa, 0, 1000)).toEqual({ x: 0, y: 100 });
    expect(posicaoNaFoto(caixa, 900, -40)).toEqual({ x: 100, y: 0 });
  });

  it('uma imagem ainda sem tamanho (não carregou) põe o ponto no meio', () => {
    expect(posicaoNaFoto({ left: 0, top: 0, width: 0, height: 0 }, 10, 10)).toEqual({ x: 50, y: 50 });
  });
});

describe('lista de pontos', () => {
  it('adiciona um ponto sem legenda, e no máximo 6', () => {
    let pontos: Ponto[] = [];
    for (let i = 0; i < 8; i += 1) pontos = adicionarPonto(pontos, 10 * i, 5);
    expect(pontos).toHaveLength(LIMITE_DE_PONTOS);
    expect(pontos[0]).toEqual({ x: 0, y: 5, texto: '' });
    expect(adicionarPonto([], 150, -3)).toEqual([{ x: 100, y: 0, texto: '' }]);
  });

  it('move um ponto, sem passar das bordas, e por passo', () => {
    const pontos = [ponto(10, 10), ponto(50, 50)];
    expect(moverPonto(pontos, 1, 70, 30)[1]).toEqual({ x: 70, y: 30, texto: 'Fivela' });
    expect(moverPonto(pontos, 1, 170, -30)[1]).toEqual({ x: 100, y: 0, texto: 'Fivela' });
    expect(moverPontoPorPasso(pontos, 0, -1, 0)[0].x).toBe(9);
    expect(moverPontoPorPasso(pontos, 0, -50, 0)[0].x).toBe(0);
    expect(pontos[0].x).toBe(10);
  });

  it('muda a legenda e remove', () => {
    const pontos = [ponto(10, 10), ponto(50, 50, 'Argola')];
    expect(textoDoPonto(pontos, 0, 'Fivela de metal')[0].texto).toBe('Fivela de metal');
    expect(removerPonto(pontos, 0)).toEqual([ponto(50, 50, 'Argola')]);
  });

  it('posição que não existe não faz nada', () => {
    const pontos = [ponto(10, 10)];
    expect(moverPonto(pontos, 3, 1, 1)).toEqual(pontos);
    expect(textoDoPonto(pontos, 3, 'x')).toEqual(pontos);
    expect(moverPontoPorPasso(pontos, 3, 1, 1)).toEqual(pontos);
  });

  it('o resultado passa no esquema da foto (até 6 pontos, legenda obrigatória)', () => {
    const pontos = adicionarPonto([], 20, 30).map((p) => ({ ...p, texto: 'Fivela' }));
    expect(esquemaFoto.safeParse({ arquivo: 'a-1.jpg', alt: 'x', pontos }).success).toBe(true);
    expect(esquemaFoto.safeParse({ arquivo: 'a-1.jpg', alt: 'x', pontos: adicionarPonto([], 20, 30) }).success).toBe(false);
  });
});

describe('passoDaSeta', () => {
  it('1% por seta, 5% com Shift, e nada para as outras teclas', () => {
    expect(passoDaSeta('ArrowLeft', false)).toEqual({ dx: -1, dy: 0 });
    expect(passoDaSeta('ArrowDown', true)).toEqual({ dx: 0, dy: 5 });
    expect(passoDaSeta('ArrowRight', false)).toEqual({ dx: 1, dy: 0 });
    expect(passoDaSeta('ArrowUp', true)).toEqual({ dx: 0, dy: -5 });
    expect(passoDaSeta('Enter', false)).toBeNull();
  });
});
