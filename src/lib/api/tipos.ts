/** Contratos da API do painel (spec §10), compartilhados entre as Pages Functions e o painel. */

import type { DadosDoCliente } from '../clientes/dados';
import type { CopiaDoPedido } from '../pedido/copia';
import type { Total } from '../pedido/valores';
import type { CategoriaDePreco } from '../precos/categorias';
import type { ResultadoDoEnvio } from './email';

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
  | 'cliente-inexistente'
  | 'email-repetido'
  | 'situacao-mudou'
  | 'verificacao-falhou'
  | 'codigo-incorreto'
  | 'codigo-invalido'
  | 'email-falhou'
  | 'ja-cadastrado'
  | 'cadastro-em-analise'
  | 'pedido-inexistente'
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

/** Pendente: pediu cadastro e espera a loja. Ativo: entra e vê preços. Bloqueado: não entra (spec da fase 8, §7.5). */
export type SituacaoDoCliente = 'pendente' | 'ativo' | 'bloqueado';

/** Um cliente como o painel recebe. Os dados vêm como guardados: e-mail em minúsculas, CNPJ e CEP sem pontuação. */
export type ClienteDoPainel = {
  id: number;
  situacao: SituacaoDoCliente;
  /** `null` só enquanto o cadastro está pendente. */
  categoria: CategoriaDePreco | null;
  dados: DadosDoCliente;
  /** O cliente já usou um código mandado para este e-mail (quem a loja cadastrou começa sem). */
  emailConfirmado: boolean;
  /** ISO 8601. */
  criadoEm: string;
  /** ISO 8601. A versão do cliente: a ficha devolve a que viu ao salvar, e o servidor recusa (409) se ela já mudou em outra aba. */
  alteradoEm: string;
};

/**
 * `GET /api/clientes/lista`. `emailLigado` é falso enquanto a chave do Resend não foi cadastrada na Cloudflare. `pedidos` (fase 8c)
 * tem, por id do cliente, quantos pedidos ele mandou pelo site e o último; quem nunca pediu fica de fora.
 */
export type ListaDeClientes = { clientes: ClienteDoPainel[]; emailLigado: boolean; pedidos: Record<string, PedidosDoCliente> };

/**
 * `POST /api/clientes/salvar`: sem `id` cadastra (ativo, com boas-vindas); com `id`, altera os dados e a categoria. A
 * categoria é obrigatória, menos ao corrigir os dados de um pedido pendente (ela só vem na aprovação).
 */
export type PedidoSalvarCliente = { id?: number; alteradoEm?: string; dados: DadosDoCliente; categoria: CategoriaDePreco | null };
export type PedidoAprovarCliente = { id: number; categoria: CategoriaDePreco };
export type PedidoBloquearCliente = { id: number; bloqueado: boolean };
export type PedidoDeCliente = { id: number };

/** A resposta das ações que mudam um cliente. `email` vem quando a ação manda um e-mail (cadastrar, aprovar e recusar). */
export type RespostaDeCliente = { cliente: ClienteDoPainel | null; email?: ResultadoDoEnvio };

/** `POST /api/cliente/codigo` (spec da fase 8, §7.2 e §7.3): pede o código por e-mail, com o token do Turnstile. */
export type PedidoDeCodigo = { email: string; finalidade: 'entrar' | 'cadastro'; turnstile: string };
/** `POST /api/cliente/entrar`: o e-mail e o código digitado. A resposta traz só o nome de exibição, para o sinal do navegador. */
export type PedidoEntrar = { email: string; codigo: string };
export type RespostaEntrar = { nome: string };
/** `POST /api/cliente/cadastro`: os dados do formulário, o código que chegou no e-mail e o aceite da Política de Privacidade. */
export type PedidoDeCadastro = { dados: DadosDoCliente; codigo: string; aceite: true };
/** `GET /api/cliente/conta` e a resposta de `POST /api/cliente/dados`: nada de categoria (o cliente não sabe que ela existe). */
export type ContaDoCliente = { nome: string; dados: DadosDoCliente; alteradoEm: string };
/** `POST /api/cliente/dados`: os dados novos (o e-mail e o CNPJ ficam como estão) e a versão que a tela abriu. */
export type PedidoSalvarDados = { dados: DadosDoCliente; alteradoEm: string };
/**
 * `GET /api/cliente/precos` (fase 8b3): `{ <id do produto>: { <id do valor do eixo principal, ou "_">: centavos } }` só com os
 * preços da categoria de quem pede. Sem o nome nem o id da categoria: o cliente não sabe que existem duas.
 */
export type PrecosDoCliente = Record<string, Record<string, number>>;

/**
 * `POST /api/cliente/pedidos` (fase 8c): o pedido que a pessoa acabou de mandar pelo WhatsApp, para o histórico dela. O servidor
 * confere os itens contra o catálogo e calcula os valores com os preços da categoria do cliente: do navegador vem só o que a
 * pessoa montou.
 */
export type PedidoParaGravar = {
  /** Gerado no navegador (letras, números e hífen): o mesmo identificador nunca grava duas vezes. */
  identificador: string;
  /** Quando a pessoa tocou em enviar, em milissegundos desde 1970. */
  enviadoEm: number;
  itens: { produtoId: string; quantidades: Record<string, number> }[];
  observacoes: string;
};
export type PedidoGravado = { numero: number };
/** Uma linha de "Seus pedidos". `enviadoEm` é ISO 8601. */
export type ResumoDoPedido = { numero: number; enviadoEm: string; unidades: number; total: Total };
/** `GET /api/cliente/historico`: 20 pedidos por página, do mais novo para o mais antigo. */
export type PaginaDePedidos = { pedidos: ResumoDoPedido[]; pagina: number; paginas: number; total: number };
/** `GET /api/cliente/pedido`: a cópia do pedido como foi enviada. */
export type PedidoDoHistorico = { numero: number; enviadoEm: string; copia: CopiaDoPedido };
/** Na lista de clientes do painel: quantos pedidos o cliente tem e o último. Quem nunca pediu fica de fora. */
export type PedidosDoCliente = { quantidade: number; ultimo: { numero: number; enviadoEm: string } };
