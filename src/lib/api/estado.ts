import type { Dependencias } from './ambiente';
import { configGithub, criarClienteGithub, viaGithub } from './github';
import { exigirSessao } from './protecao';
import { comTratamento, ErroApi, respostaJson } from './respostas';
import type { ConteudoBruto, EstadoApi } from './tipos';

function lerJsonDoRepositorio(textos: Record<string, string>, caminho: string): unknown {
  const texto = textos[caminho];
  if (texto === undefined) throw new ErroApi(502, 'conteudo-invalido', `${caminho} não existe no repositório.`);
  try {
    return JSON.parse(texto);
  } catch {
    throw new ErroApi(502, 'conteudo-invalido', `${caminho} não é um JSON válido.`);
  }
}

/** Junta os JSON de `content/`. Sem validar os esquemas: isso é do painel (antes) e do build (depois). */
export function montarConteudo(textos: Record<string, string>): ConteudoBruto {
  const produtos = Object.keys(textos)
    .filter((caminho) => caminho.startsWith('content/produtos/'))
    .sort()
    .map((caminho) => lerJsonDoRepositorio(textos, caminho));
  return {
    config: lerJsonDoRepositorio(textos, 'content/config.json'),
    linhas: lerJsonDoRepositorio(textos, 'content/linhas.json'),
    categorias: lerJsonDoRepositorio(textos, 'content/categorias.json'),
    cores: lerJsonDoRepositorio(textos, 'content/cores.json'),
    produtos,
    precos: 'content/precos.json' in textos ? lerJsonDoRepositorio(textos, 'content/precos.json') : undefined,
  };
}

/** `GET /api/estado`: o commit atual, o SHA de cada arquivo de `content/` e o conteúdo (spec §10). Também confere a sessão do painel. */
export function manipularEstado(request: Request, deps: Dependencias): Promise<Response> {
  return comTratamento(async () => {
    await exigirSessao(request, deps);
    const github = criarClienteGithub(configGithub(deps.env), deps.fetch);
    const estado = await viaGithub(() => github.lerEstado());
    const arquivos = await viaGithub(() => github.lerArquivos(estado.arvore));
    const corpo: EstadoApi = { sha: estado.commit, arquivos, conteudo: montarConteudo(estado.textos) };
    return respostaJson(corpo);
  });
}
