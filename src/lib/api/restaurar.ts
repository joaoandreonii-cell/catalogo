import { dataHoraCurta } from '../texto/datas';
import type { Dependencias } from './ambiente';
import { SHA_GIT } from './caminhos';
import { lerJson } from './corpo';
import { configGithub, criarClienteGithub, viaGithub, type ClienteGithub } from './github';
import { LIMITE_HISTORICO, PREFIXO_DO_PAINEL } from './historico';
import { MAXIMO_DE_TENTATIVAS } from './publicar';
import { exigirJson, exigirOrigem, exigirSessao } from './protecao';
import { comTratamento, ErroApi, respostaJson } from './respostas';
import type { RespostaSha } from './tipos';

const versaoDesconhecida = () =>
  new ErroApi(404, 'versao-desconhecida', `Essa versão não está entre as últimas ${LIMITE_HISTORICO} publicações do catálogo.`);

export function mensagemDaRestauracao(sha: string, dataIso: string): string {
  const data = new Date(dataIso);
  const quando = Number.isNaN(data.getTime()) ? '' : ` de ${dataHoraCurta(data)}`;
  return `${PREFIXO_DO_PAINEL} volta o catálogo para a versão${quando} (${sha.slice(0, 7)})`;
}

async function restaurar(github: ClienteGithub, sha: string): Promise<string> {
  // Só vale voltar para uma das publicações da lista do histórico: é de onde o painel tira o SHA.
  const historico = await github.historicoDoConteudo(LIMITE_HISTORICO);
  if (!historico.some((c) => c.sha === sha)) throw versaoDesconhecida();
  const alvo = await github.lerCommit(sha);
  const conteudoAlvo = await github.subarvoreDoConteudo(alvo.arvore);
  if (!conteudoAlvo) throw versaoDesconhecida();

  for (let tentativa = 1; tentativa <= MAXIMO_DE_TENTATIVAS; tentativa += 1) {
    const cabeca = await github.lerCabeca();
    // Já está igual: não cria commit vazio (cada commit gasta um dos 500 builds do mês).
    if ((await github.subarvoreDoConteudo(cabeca.arvore)) === conteudoAlvo) return cabeca.commit;
    const arvore = await github.criarArvore(cabeca.arvore, [{ path: 'content', mode: '040000', type: 'tree', sha: conteudoAlvo }]);
    const commit = await github.criarCommit(mensagemDaRestauracao(sha, alvo.data), arvore, cabeca.commit);
    if ((await github.atualizarRamo(commit)) === 'ok') return commit;
  }
  throw new ErroApi(503, 'repositorio-ocupado', 'O repositório está recebendo outras alterações. Tente de novo em instantes.');
}

/** `POST /api/restaurar` (spec §10): um commit novo com `content/` igual ao do commit escolhido. O código não muda. */
export function manipularRestaurar(request: Request, deps: Dependencias): Promise<Response> {
  return comTratamento(async () => {
    exigirOrigem(request);
    await exigirSessao(request, deps);
    exigirJson(request);
    const github = criarClienteGithub(configGithub(deps.env), deps.fetch);
    const sha = (await lerJson(request, 4096) as { sha?: unknown } | null)?.sha;
    if (typeof sha !== 'string' || !SHA_GIT.test(sha)) throw new ErroApi(400, 'pedido-invalido', 'Informe a versão (SHA) que deve voltar.');
    const commit = await viaGithub(() => restaurar(github, sha));
    const corpo: RespostaSha = { sha: commit };
    return respostaJson(corpo);
  });
}
