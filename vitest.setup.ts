import '@testing-library/jest-dom/vitest';
import { cleanup } from '@testing-library/react';
import { afterEach } from 'vitest';

class IntersectionObserverFalso {
  readonly root = null;
  readonly rootMargin = '';
  readonly thresholds: number[] = [];
  observe() {}
  unobserve() {}
  disconnect() {}
  takeRecords() {
    return [];
  }
}

globalThis.IntersectionObserver ??= IntersectionObserverFalso as unknown as typeof IntersectionObserver;

// O jsdom não implementa showModal()/close() do <dialog> (usados pela busca).
if (typeof HTMLDialogElement !== 'undefined' && !HTMLDialogElement.prototype.showModal) {
  HTMLDialogElement.prototype.showModal = function showModal(this: HTMLDialogElement) {
    this.open = true;
  };
  HTMLDialogElement.prototype.close = function close(this: HTMLDialogElement) {
    if (!this.open) return;
    this.open = false;
    this.dispatchEvent(new Event('close'));
  };
}

// O jsdom não implementa matchMedia (usado pela grade para escolher planilha ou sanfona). Esta versão entende
// "(min-width: Npx)" contra window.innerWidth e avisa "change" quando a janela é redimensionada.
class ListaDeMidiaFalsa extends EventTarget {
  readonly media: string;
  onchange = null;
  constructor(media: string) {
    super();
    this.media = media;
    window.addEventListener('resize', () => this.dispatchEvent(new Event('change')));
  }
  get matches(): boolean {
    const minimo = /\(min-width:\s*(\d+)px\)/.exec(this.media);
    return minimo !== null && window.innerWidth >= Number(minimo[1]);
  }
  addListener(ouvinte: EventListener) {
    this.addEventListener('change', ouvinte);
  }
  removeListener(ouvinte: EventListener) {
    this.removeEventListener('change', ouvinte);
  }
}

if (typeof window !== 'undefined' && !window.matchMedia) {
  const listas = new Map<string, ListaDeMidiaFalsa>();
  window.matchMedia = (media: string) => {
    let lista = listas.get(media);
    if (!lista) {
      lista = new ListaDeMidiaFalsa(media);
      listas.set(media, lista);
    }
    return lista as unknown as MediaQueryList;
  };
}

afterEach(() => cleanup());

// O jsdom não implementa URL.createObjectURL (o painel mostra as fotos novas, ainda não publicadas, por ele).
if (typeof URL.createObjectURL !== 'function') {
  let contador = 0;
  URL.createObjectURL = () => `blob:teste-${(contador += 1)}`;
  URL.revokeObjectURL = () => {};
}

// Versões antigas do jsdom não têm PointerEvent (o painel arrasta os pontos de anatomia com ele).
if (typeof window !== 'undefined' && typeof window.PointerEvent === 'undefined') {
  class PointerEventFalso extends MouseEvent {
    readonly pointerId: number;
    constructor(tipo: string, init: PointerEventInit = {}) {
      super(tipo, init);
      this.pointerId = init.pointerId ?? 1;
    }
  }
  window.PointerEvent = PointerEventFalso as unknown as typeof PointerEvent;
}
