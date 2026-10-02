import { describe, expect, it } from 'vitest';
import { descricaoPdf, urlDoPdf } from './menu';

describe('menu de PDFs', () => {
  it('a URL é fixa, em /pdf/', () => {
    expect(urlDoPdf({ arquivo: 'linha-pet.pdf' })).toBe('/pdf/linha-pet.pdf');
  });

  it('descreve tamanho e data no horário da loja', () => {
    expect(descricaoPdf({ bytes: 1_782_579, atualizadoEm: '2026-10-02T11:00:00.000Z' })).toBe('1,7 MB · 02/10/2026');
    expect(descricaoPdf({ bytes: 430_000, atualizadoEm: '2026-10-03T01:00:00.000Z' })).toBe('420 KB · 02/10/2026');
  });
});
