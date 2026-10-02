/** Só para testes: muda a largura da janela do jsdom e avisa o matchMedia falso do vitest.setup.ts. */
export function definirLarguraDaJanela(largura: number): void {
  Object.defineProperty(window, 'innerWidth', { configurable: true, writable: true, value: largura });
  window.dispatchEvent(new Event('resize'));
}
