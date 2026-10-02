import { describe, expect, it } from 'vitest';
import { dataCurta, dataHoraCurta, mesAno } from './datas';

describe('datas no horário da loja', () => {
  it('formata dia, mês e ano com dois dígitos', () => {
    expect(dataCurta(new Date('2026-10-02T12:00:00-03:00'))).toBe('02/10/2026');
    expect(mesAno(new Date('2026-10-02T12:00:00-03:00'))).toBe('out/2026');
  });

  it('usa o fuso de Brasília, não o UTC do build', () => {
    const virada = new Date('2026-11-01T01:30:00Z'); // 31/10, 22h30 em Brasília
    expect(dataCurta(virada)).toBe('31/10/2026');
    expect(mesAno(virada)).toBe('out/2026');
  });

  it('nomeia os doze meses', () => {
    const meses = Array.from({ length: 12 }, (_, i) => mesAno(new Date(Date.UTC(2026, i, 15, 15))));
    expect(meses).toEqual(['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'].map((m) => `${m}/2026`));
  });
});

describe('dataHoraCurta', () => {
  it('mostra data e hora no horário da loja, com 24 horas', () => {
    expect(dataHoraCurta(new Date('2026-10-01T14:32:00-03:00'))).toBe('01/10/2026 14:32');
    expect(dataHoraCurta(new Date('2026-10-02T00:05:00-03:00'))).toBe('02/10/2026 00:05');
  });

  it('usa o fuso de Brasília, não o UTC do servidor', () => {
    expect(dataHoraCurta(new Date('2026-10-02T02:30:00Z'))).toBe('01/10/2026 23:30');
  });
});
