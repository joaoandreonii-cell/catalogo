/** As datas do catálogo seguem o horário da loja, mesmo quando o build roda em UTC (Cloudflare). */
export const FUSO_DA_LOJA = 'America/Sao_Paulo';

const MESES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];

function partes(data: Date): { dia: string; mes: string; ano: string } {
  const formato = new Intl.DateTimeFormat('pt-BR', { timeZone: FUSO_DA_LOJA, day: '2-digit', month: '2-digit', year: 'numeric' });
  const valores = Object.fromEntries(formato.formatToParts(data).map((p) => [p.type, p.value]));
  return { dia: valores.day, mes: valores.month, ano: valores.year };
}

/** "02/10/2026" */
export function dataCurta(data: Date): string {
  const { dia, mes, ano } = partes(data);
  return `${dia}/${mes}/${ano}`;
}

/** "out/2026" (capa do PDF, spec §11). */
export function mesAno(data: Date): string {
  const { mes, ano } = partes(data);
  return `${MESES[Number(mes) - 1]}/${ano}`;
}

/** "01/10/2026 14:32" (mensagem de restauração do painel, spec §9.6). */
export function dataHoraCurta(data: Date): string {
  const formato = new Intl.DateTimeFormat('pt-BR', { timeZone: FUSO_DA_LOJA, hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });
  return `${dataCurta(data)} ${formato.format(data)}`;
}
