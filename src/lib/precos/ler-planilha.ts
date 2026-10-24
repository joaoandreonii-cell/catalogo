import { lerCsv } from './csv';
import { ErroDePlanilha, lerXlsx, type Celula } from './xlsx';

/** O maior arquivo aceito na importação: a planilha de hoje tem uns 15 KB. */
export const LIMITE_DA_PLANILHA = 2 * 1024 * 1024;

/** O aviso do arquivo grande demais (a tela confere o tamanho antes de ler, e `lerPlanilha` confere de novo). */
export const ARQUIVO_GRANDE_DEMAIS = 'O arquivo passa de 2 MB. A planilha de preços é bem menor: confira se escolheu o arquivo certo.';

/**
 * As células do arquivo que a pessoa escolheu: `.xlsx` (reconhecido pelo começo do zip, "PK", qualquer que seja o nome)
 * ou `.csv`. Lança `ErroDePlanilha` com a mensagem para a pessoa.
 */
export async function lerPlanilha(nome: string, bytes: Uint8Array): Promise<Celula[][]> {
  if (bytes.length > LIMITE_DA_PLANILHA) throw new ErroDePlanilha(ARQUIVO_GRANDE_DEMAIS);
  if (bytes[0] === 0x50 && bytes[1] === 0x4b) return lerXlsx(bytes);
  if (/\.csv$/i.test(nome)) return lerCsv(bytes);
  throw new ErroDePlanilha('Escolha a planilha em .xlsx (a que o painel baixa) ou em .csv.');
}
