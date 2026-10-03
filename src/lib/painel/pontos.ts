import type { Ponto } from '../conteudo/esquemas';
import { comItem, semItem } from './listas';

/** Os pontos de anatomia (spec §6.2 e §9.4): posição em % da foto, legenda, no máximo 6 por foto. */
export const LIMITE_DE_PONTOS = 6;

/** Passo das setas do teclado ao mover um ponto, e o passo grande (com Shift), em % da foto. */
export const PASSO_PEQUENO = 1;
export const PASSO_GRANDE = 5;

const entre0e100 = (n: number) => Math.min(100, Math.max(0, n));
const umaCasa = (n: number) => Math.round(n * 10) / 10;

/** Limita uma coordenada ao intervalo 0–100 e a uma casa decimal; entrada que não é número vira 0. */
export function coordenada(valor: number): number {
  return Number.isFinite(valor) ? umaCasa(entre0e100(valor)) : 0;
}

type Caixa = { left: number; top: number; width: number; height: number };

/** Onde caiu um toque ou clique, em % da foto (a caixa é a da própria imagem). Fora dela, vai para a borda mais próxima. */
export function posicaoNaFoto(caixa: Caixa, clientX: number, clientY: number): { x: number; y: number } {
  if (caixa.width <= 0 || caixa.height <= 0) return { x: 50, y: 50 };
  return { x: coordenada(((clientX - caixa.left) / caixa.width) * 100), y: coordenada(((clientY - caixa.top) / caixa.height) * 100) };
}

/** Um ponto novo, sem legenda ainda (a pessoa a escreve em seguida). Com 6 pontos, a lista fica como está. */
export function adicionarPonto(pontos: readonly Ponto[], x: number, y: number): Ponto[] {
  if (pontos.length >= LIMITE_DE_PONTOS) return [...pontos];
  return [...pontos, { x: coordenada(x), y: coordenada(y), texto: '' }];
}

export function moverPonto(pontos: readonly Ponto[], indice: number, x: number, y: number): Ponto[] {
  const atual = pontos[indice];
  return atual ? comItem(pontos, indice, { ...atual, x: coordenada(x), y: coordenada(y) }) : [...pontos];
}

export function moverPontoPorPasso(pontos: readonly Ponto[], indice: number, dx: number, dy: number): Ponto[] {
  const atual = pontos[indice];
  return atual ? moverPonto(pontos, indice, atual.x + dx, atual.y + dy) : [...pontos];
}

export function textoDoPonto(pontos: readonly Ponto[], indice: number, texto: string): Ponto[] {
  const atual = pontos[indice];
  return atual ? comItem(pontos, indice, { ...atual, texto }) : [...pontos];
}

export function removerPonto(pontos: readonly Ponto[], indice: number): Ponto[] {
  return semItem(pontos, indice);
}

/** O passo de uma tecla de seta (`dx`, `dy` em -1, 0 ou 1). */
export function passoDaSeta(tecla: string, grande: boolean): { dx: number; dy: number } | null {
  const passo = grande ? PASSO_GRANDE : PASSO_PEQUENO;
  switch (tecla) {
    case 'ArrowLeft':
      return { dx: -passo, dy: 0 };
    case 'ArrowRight':
      return { dx: passo, dy: 0 };
    case 'ArrowUp':
      return { dx: 0, dy: -passo };
    case 'ArrowDown':
      return { dx: 0, dy: passo };
    default:
      return null;
  }
}
