import type { Dependencias } from './ambiente';
import { configGithub, criarClienteGithub, viaGithub } from './github';
import { exigirSessao } from './protecao';
import { comTratamento, respostaJson } from './respostas';
import type { ItemHistorico } from './tipos';

export const LIMITE_HISTORICO = 20;
export const PREFIXO_DO_PAINEL = 'Painel:';

export function origemDoCommit(mensagem: string): ItemHistorico['origem'] {
  return mensagem.startsWith(PREFIXO_DO_PAINEL) ? 'painel' : 'outra';
}

/** `GET /api/historico`: as últimas 20 publicações que mexeram em `content/` (spec §9.6). */
export function manipularHistorico(request: Request, deps: Dependencias): Promise<Response> {
  return comTratamento(async () => {
    await exigirSessao(request, deps);
    const github = criarClienteGithub(configGithub(deps.env), deps.fetch);
    const commits = await viaGithub(() => github.historicoDoConteudo(LIMITE_HISTORICO));
    const itens: ItemHistorico[] = commits.map((c) => {
      const mensagem = c.mensagem.split('\n')[0].trim();
      return { sha: c.sha, data: c.data, mensagem, origem: origemDoCommit(mensagem) };
    });
    return respostaJson(itens);
  });
}
