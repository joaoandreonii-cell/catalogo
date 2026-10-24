import { describe, expect, it } from 'vitest';
import { lerCsv } from './csv';

const utf8 = (s: string) => new TextEncoder().encode(s);
/** Como o Excel em português grava o "CSV (separado por vírgulas)": Windows-1252, ponto e vírgula e CRLF. */
const windows1252 = (s: string) => new Uint8Array([...s].map((c) => c.charCodeAt(0)));

describe('lerCsv', () => {
  it('o CSV do Excel em português: ponto e vírgula, acentos em Windows-1252 e CRLF', () => {
    expect(lerCsv(windows1252('Produto;Lojista;Atacado;Código (não altere)\r\nCinto;89,00;;cinto-teste/_\r\n'))).toEqual([
      ['Produto', 'Lojista', 'Atacado', 'Código (não altere)'],
      ['Cinto', '89,00', null, 'cinto-teste/_'],
    ]);
  });

  it('o "CSV UTF-8" do Excel, com a marca do começo (BOM)', () => {
    expect(lerCsv(new Uint8Array([0xef, 0xbb, 0xbf, ...utf8('Código;Lojista\nx/_;7,80')]))).toEqual([
      ['Código', 'Lojista'],
      ['x/_', '7,80'],
    ]);
  });

  it('vírgula como separador (planilha em inglês), com aspas, aspas dobradas e quebra de linha dentro das aspas', () => {
    expect(lerCsv(utf8('Produto,Lojista,Código\n"Cinto ""Pro"", couro",7.80,a/_\n"duas\nlinhas",,b/_'))).toEqual([
      ['Produto', 'Lojista', 'Código'],
      ['Cinto "Pro", couro', '7.80', 'a/_'],
      ['duas\nlinhas', null, 'b/_'],
    ]);
  });

  it('uma linha em branco no meio continua contando: a linha 3 do arquivo é linhas[2]', () => {
    const linhas = lerCsv(utf8('Código;Lojista\n;\nx/_;7,80'));
    expect(linhas[1]).toEqual([]);
    expect(linhas[2]).toEqual(['x/_', '7,80']);
  });

  it('tabulação como separador', () => {
    expect(lerCsv(utf8('Código\tLojista\nx/_\t7,80'))).toEqual([
      ['Código', 'Lojista'],
      ['x/_', '7,80'],
    ]);
  });
});
