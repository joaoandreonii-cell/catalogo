import { erroDaSenhaNova, gerarHashSenha, ITERACOES_PADRAO } from '../../src/lib/api/senha';

/** O que o script escreve: a saída (a linha do hash), os erros (lembretes e explicações) e o código de saída. */
export type Impressao = { codigo: 0 | 1; saida: string; erros: string };

/** O fim de linha que o Enter (ou o `echo`) deixa não faz parte da senha. Só um sai: o resto é da senha. */
export function senhaDaEntrada(texto: string): string {
  return texto.replace(/\r?\n$/, '');
}

/** `--iteracoes 20000`, ou as 10.000 de padrão. */
export function iteracoesPedidas(argumentos: readonly string[]): number {
  const posicao = argumentos.indexOf('--iteracoes');
  return posicao === -1 ? ITERACOES_PADRAO : Number(argumentos[posicao + 1]);
}

/**
 * O que `npm run gerar-hash-senha` imprime para uma senha: a linha `ADMIN_SENHA_HASH=…` e o lembrete de cadastrá-la como
 * segredo; ou, com senha curta ou iterações que os Workers não aceitam, só a explicação, com código 1. A senha nunca aparece.
 */
export async function linhaDoHash(senha: string, argumentos: readonly string[]): Promise<Impressao> {
  const erro = erroDaSenhaNova(senha);
  if (erro) return { codigo: 1, saida: '', erros: `${erro}\n` };
  try {
    const hash = await gerarHashSenha(senha, iteracoesPedidas(argumentos));
    return {
      codigo: 0,
      saida: `ADMIN_SENHA_HASH=${hash}\n`,
      erros: '\nCadastre esse valor como segredo (Secret) do projeto na Cloudflare. Não o grave no repositório.\n',
    };
  } catch (e) {
    return { codigo: 1, saida: '', erros: `${e instanceof Error ? e.message : String(e)}\n` };
  }
}
