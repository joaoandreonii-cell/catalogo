/** Contratos da API do painel (spec §10), compartilhados entre as Pages Functions e o painel. */

export type CodigoErro =
  | 'configuracao'
  | 'origem-invalida'
  | 'tipo-invalido'
  | 'nao-autenticado'
  | 'senha-incorreta'
  | 'limite-de-tentativas'
  | 'json-invalido'
  | 'pedido-invalido'
  | 'caminho-invalido'
  | 'muito-grande'
  | 'conflito'
  | 'foto-nao-enviada'
  | 'versao-desconhecida'
  | 'rota-inexistente'
  | 'metodo-nao-permitido'
  | 'github-token'
  | 'github-limite'
  | 'github-indisponivel'
  | 'github-configuracao'
  | 'github-resposta'
  | 'repositorio-ocupado'
  | 'conteudo-invalido'
  | 'interno';

/** Corpo de toda resposta de erro. `conflitos` só vem no 409 de `/api/publicar`. */
export type CorpoErro = { erro: CodigoErro; mensagem: string; conflitos?: string[] };

/** O conteúdo como veio do repositório: ainda não passou pelos esquemas (o painel valida com `lerBase`; o build, depois). */
export type ConteudoBruto = {
  config: unknown;
  linhas: unknown;
  categorias: unknown;
  cores: unknown;
  produtos: unknown[];
  /** `content/precos.json` (fase 8a); ausente quando o arquivo ainda não existe. Só o painel recebe isto. */
  precos?: unknown;
};

/** `GET /api/estado`. */
export type EstadoApi = {
  /** Commit atual da branch. */
  sha: string;
  /** Caminho (`content/…`) → SHA do blob, de todos os arquivos de `content/`, fotos incluídas. */
  arquivos: Record<string, string>;
  conteudo: ConteudoBruto;
};

/**
 * Um arquivo do pedido de publicação.
 * - `gravar` de JSON leva `texto`; `gravar` de foto leva `blobSha` (devolvido por `/api/blob`);
 * - `apagar` não leva nenhum dos dois;
 * - `shaOriginal` é o SHA do blob que o painel viu em `/api/estado`, ou `null` se o arquivo é novo.
 */
export type ArquivoPublicacao = {
  caminho: string;
  acao: 'gravar' | 'apagar';
  texto?: string;
  blobSha?: string;
  shaOriginal: string | null;
};

export type PedidoPublicar = { mensagem: string; arquivos: ArquivoPublicacao[] };
export type PedidoRestaurar = { sha: string };
export type RespostaSha = { sha: string };

export type ItemHistorico = {
  sha: string;
  /** ISO 8601. */
  data: string;
  /** Primeira linha da mensagem do commit. */
  mensagem: string;
  origem: 'painel' | 'outra';
};
