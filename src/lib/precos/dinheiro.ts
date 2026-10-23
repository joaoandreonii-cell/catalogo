import { MAXIMO_EM_CENTAVOS } from './esquema';

export type LeituraDeReais = { tipo: 'vazio' } | { tipo: 'valor'; centavos: number } | { tipo: 'invalido' };

const INVALIDO: LeituraDeReais = { tipo: 'invalido' };

/** "7,80", "7.80", "7", "R$ 7,80", "1.234,56" (o Excel copia com espaço sem quebra depois do R$) → centavos. Vazio tira o preço. */
export function lerReais(texto: string): LeituraDeReais {
  // Só o espaço depois do R$ e o das pontas saem: um espaço ou tabulação no meio (duas células coladas) não pode juntar dois números num só.
  const limpo = texto.replace(/^\s*R\$\s*/i, '').trim();
  if (limpo === '') return { tipo: 'vazio' };
  let inteiro: string;
  let fracao = '';
  if (/^(?:\d{1,3}(?:\.\d{3})+|\d+),\d{1,2}$/.test(limpo)) {
    [inteiro, fracao] = limpo.split(',');
    inteiro = inteiro.replaceAll('.', '');
  } else if (/^\d+\.\d{1,2}$/.test(limpo)) {
    [inteiro, fracao] = limpo.split('.');
  } else if (/^\d{1,3}(?:\.\d{3})+$/.test(limpo)) {
    inteiro = limpo.replaceAll('.', '');
  } else if (/^\d+$/.test(limpo)) {
    inteiro = limpo;
  } else {
    return INVALIDO;
  }
  const centavos = Number(inteiro) * 100 + Number(fracao.padEnd(2, '0'));
  if (centavos < 1 || centavos > MAXIMO_EM_CENTAVOS) return INVALIDO;
  return { tipo: 'valor', centavos };
}

/** 78000 → "780,00"; 123456 → "1.234,56" (sem o "R$": o campo do painel já diz que é em reais). */
export function formatarReais(centavos: number): string {
  const reais = Math.floor(centavos / 100);
  const fracao = String(centavos % 100).padStart(2, '0');
  return `${String(reais).replace(/\B(?=(\d{3})+(?!\d))/g, '.')},${fracao}`;
}
