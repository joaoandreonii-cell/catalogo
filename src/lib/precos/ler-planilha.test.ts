// @vitest-environment jsdom
import { describe, expect, it } from 'vitest';
import { lerPlanilha } from './ler-planilha';
import { escreverXlsx } from './xlsx';

const xlsx = escreverXlsx({ aba: 'Preços', colunas: [{ titulo: 'Código', largura: 10 }], linhas: [['a/_']] });

describe('lerPlanilha', () => {
  it('reconhece o .xlsx pelo conteúdo, mesmo com outro nome', async () => {
    expect(await lerPlanilha('precos (1).XLSX', xlsx)).toEqual([['Código'], ['a/_']]);
    expect(await lerPlanilha('sem-extensao', xlsx)).toEqual([['Código'], ['a/_']]);
  });

  it('lê o .csv', async () => {
    expect(await lerPlanilha('precos.csv', new TextEncoder().encode('Código;Lojista\na/_;7,80'))).toEqual([
      ['Código', 'Lojista'],
      ['a/_', '7,80'],
    ]);
  });

  it('outro tipo de arquivo é recusado com o que escolher', async () => {
    await expect(lerPlanilha('precos.pdf', new TextEncoder().encode('%PDF-1.7'))).rejects.toThrow('Escolha a planilha em .xlsx (a que o painel baixa) ou em .csv.');
  });

  it('arquivo grande demais é recusado antes de ler', async () => {
    await expect(lerPlanilha('precos.csv', new Uint8Array(2 * 1024 * 1024 + 1))).rejects.toThrow(
      'O arquivo passa de 2 MB. A planilha de preços é bem menor: confira se escolheu o arquivo certo.',
    );
  });
});
