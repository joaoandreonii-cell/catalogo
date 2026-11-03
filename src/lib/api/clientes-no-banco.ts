import { normalizarDadosDoCliente, type DadosDoCliente } from '../clientes/dados';
import type { CategoriaDePreco } from '../precos/categorias';
import type { BancoD1, ValorD1 } from './ambiente';
import { ErroApi } from './respostas';
import type { ClienteDoPainel, SituacaoDoCliente } from './tipos';

type Linha = {
  id: number;
  situacao: SituacaoDoCliente;
  categoria: CategoriaDePreco | null;
  email: string;
  razao_social: string;
  nome_fantasia: string;
  cnpj: string;
  contato: string;
  cep: string;
  rua: string;
  numero: string;
  complemento: string;
  bairro: string;
  cidade: string;
  uf: string;
  email_confirmado_em: number | null;
  criado_em: number;
  alterado_em: number;
};

const COLUNAS =
  'id, situacao, categoria, email, razao_social, nome_fantasia, cnpj, contato, cep, rua, numero, complemento, bairro, cidade, uf, email_confirmado_em, criado_em, alterado_em';
const COLUNAS_DOS_DADOS = ['email', 'razao_social', 'nome_fantasia', 'cnpj', 'contato', 'cep', 'rua', 'numero', 'complemento', 'bairro', 'cidade', 'uf'];

const valoresDosDados = (d: DadosDoCliente): ValorD1[] => [d.email, d.razaoSocial, d.nomeFantasia, d.cnpj, d.contato, d.cep, d.rua, d.numero, d.complemento, d.bairro, d.cidade, d.uf];

function deLinha(l: Linha): ClienteDoPainel {
  return {
    id: l.id,
    situacao: l.situacao,
    categoria: l.categoria,
    dados: {
      razaoSocial: l.razao_social,
      nomeFantasia: l.nome_fantasia,
      cnpj: l.cnpj,
      contato: l.contato,
      email: l.email,
      cep: l.cep,
      rua: l.rua,
      numero: l.numero,
      complemento: l.complemento,
      bairro: l.bairro,
      cidade: l.cidade,
      uf: l.uf,
    },
    emailConfirmado: l.email_confirmado_em !== null,
    criadoEm: new Date(l.criado_em).toISOString(),
    alteradoEm: new Date(l.alterado_em).toISOString(),
  };
}

/** Todos os clientes, na ordem em que chegaram. São dezenas: o painel recebe a lista inteira e busca nela. */
export async function listarClientes(db: BancoD1): Promise<ClienteDoPainel[]> {
  return (await db.prepare(`SELECT ${COLUNAS} FROM clientes ORDER BY id`).all<Linha>()).results.map(deLinha);
}

export async function obterCliente(db: BancoD1, id: number): Promise<ClienteDoPainel | null> {
  const linha = await db.prepare(`SELECT ${COLUNAS} FROM clientes WHERE id = ?`).bind(id).first<Linha>();
  return linha ? deLinha(linha) : null;
}

/** O cliente do e-mail (já normalizado: em minúsculas e sem espaços), em qualquer situação. */
export async function obterClientePorEmail(db: BancoD1, email: string): Promise<ClienteDoPainel | null> {
  const linha = await db.prepare(`SELECT ${COLUNAS} FROM clientes WHERE email = ?`).bind(email).first<Linha>();
  return linha ? deLinha(linha) : null;
}

/** O primeiro código certo confirma o e-mail de quem a loja cadastrou (spec §7.5). Não mexe na versão do cliente. */
export async function confirmarEmail(db: BancoD1, id: number, agora: number): Promise<void> {
  await db.prepare('UPDATE clientes SET email_confirmado_em = ? WHERE id = ? AND email_confirmado_em IS NULL').bind(agora, id).run();
}

const emailRepetido = (razaoSocial?: string) =>
  new ErroApi(409, 'email-repetido', razaoSocial ? `Já existe um cliente com este e-mail: ${razaoSocial}.` : 'Já existe um cliente com este e-mail.');

/** O outro cliente que já usa o e-mail (o e-mail é único: é com ele que o cliente entra). */
async function conferirEmailLivre(db: BancoD1, email: string, exceto: number | null): Promise<void> {
  const outro = await db.prepare('SELECT id, razao_social FROM clientes WHERE email = ? AND id IS NOT ?').bind(email, exceto).first<{ razao_social: string }>();
  if (outro) throw emailRepetido(outro.razao_social);
}

/** Duas gravações ao mesmo tempo com o mesmo e-mail: a do banco é a última palavra. */
function traduzirUnicidade(e: unknown): never {
  if (e instanceof Error && /UNIQUE constraint failed: clientes\.email/.test(e.message)) throw emailRepetido();
  throw e;
}

export type NovoCliente = {
  dados: DadosDoCliente;
  situacao: SituacaoDoCliente;
  categoria: CategoriaDePreco | null;
  emailConfirmado: boolean;
  agora: number;
};

/** Grava um cliente novo, com os dados normalizados. E-mail já usado dá 409. */
export async function inserirCliente(db: BancoD1, novo: NovoCliente): Promise<ClienteDoPainel> {
  const dados = normalizarDadosDoCliente(novo.dados);
  await conferirEmailLivre(db, dados.email, null);
  const marcas = Array(COLUNAS_DOS_DADOS.length + 5).fill('?').join(', ');
  const r = await db
    .prepare(`INSERT INTO clientes (situacao, categoria, ${COLUNAS_DOS_DADOS.join(', ')}, email_confirmado_em, criado_em, alterado_em) VALUES (${marcas})`)
    .bind(novo.situacao, novo.categoria, ...valoresDosDados(dados), novo.emailConfirmado ? novo.agora : null, novo.agora, novo.agora)
    .run()
    .catch(traduzirUnicidade);
  return (await obterCliente(db, r.meta.last_row_id))!;
}

/**
 * Troca os dados e, de quem não está pendente, a categoria. Um e-mail novo volta a ser "não confirmado" (o cliente confirma
 * no primeiro código). `null` se o cliente não existe mais ou se a versão dele (`versaoEsperada`, o `alterado_em` que a ficha viu)
 * já mudou em outra aba: quem chama diferencia os dois. A versão sempre avança, mesmo com o relógio parado.
 */
export async function alterarCliente(db: BancoD1, id: number, dadosNovos: DadosDoCliente, categoria: CategoriaDePreco | null, agora: number, versaoEsperada: number): Promise<ClienteDoPainel | null> {
  const dados = normalizarDadosDoCliente(dadosNovos);
  await conferirEmailLivre(db, dados.email, id);
  const atribuicoes = COLUNAS_DOS_DADOS.map((coluna) => `${coluna} = ?`).join(', ');
  const r = await db
    .prepare(
      `UPDATE clientes SET ${atribuicoes},
         categoria = CASE WHEN situacao = 'pendente' THEN NULL ELSE coalesce(?, categoria) END,
         email_confirmado_em = CASE WHEN email = ? THEN email_confirmado_em ELSE NULL END,
         alterado_em = max(?, alterado_em + 1)
       WHERE id = ? AND alterado_em = ?`,
    )
    .bind(...valoresDosDados(dados), categoria, dados.email, agora, id, versaoEsperada)
    .run()
    .catch(traduzirUnicidade);
  return r.meta.changes > 0 ? obterCliente(db, id) : null;
}

/**
 * Muda a situação só se ela ainda for `de` (aprovar só um pendente, bloquear só um ativo...); a categoria, quando vem,
 * entra junto. `null` quando nada mudou: o cliente sumiu ou já mudou de situação em outra aba. Bloquear derruba na hora as
 * sessões abertas do cliente (spec da fase 8, §7.4), na mesma transação.
 */
export async function mudarSituacao(
  db: BancoD1,
  id: number,
  de: SituacaoDoCliente,
  para: SituacaoDoCliente,
  categoria: CategoriaDePreco | null,
  agora: number,
): Promise<ClienteDoPainel | null> {
  const [r] = await db.batch([
    db
      .prepare('UPDATE clientes SET situacao = ?, categoria = coalesce(?, categoria), alterado_em = max(?, alterado_em + 1) WHERE id = ? AND situacao = ?')
      .bind(para, categoria, agora, id, de),
    db.prepare("DELETE FROM sessoes WHERE cliente_id = ?1 AND EXISTS (SELECT 1 FROM clientes WHERE id = ?1 AND situacao = 'bloqueado')").bind(id),
  ]);
  return r.meta.changes > 0 ? obterCliente(db, id) : null;
}

/**
 * Apaga o cliente na hora, com as sessões, os códigos e os pedidos dele, numa transação (spec da fase 8, §7.9 e §8); com `situacao`,
 * só se ele ainda estiver nela (recusar só apaga um pedido que continua pendente). `false` quando nada foi apagado.
 */
export async function apagarCliente(db: BancoD1, id: number, situacao: SituacaoDoCliente | null = null): Promise<boolean> {
  const desteCliente = 'SELECT {coluna} FROM clientes WHERE id = ?1 AND (?2 IS NULL OR situacao = ?2)';
  const resultados = await db.batch([
    db.prepare(`DELETE FROM pedidos WHERE cliente_id IN (${desteCliente.replace('{coluna}', 'id')})`).bind(id, situacao),
    db.prepare(`DELETE FROM sessoes WHERE cliente_id IN (${desteCliente.replace('{coluna}', 'id')})`).bind(id, situacao),
    db.prepare(`DELETE FROM codigos WHERE email IN (${desteCliente.replace('{coluna}', 'email')})`).bind(id, situacao),
    // A contagem de códigos pedidos para o e-mail também sai: a Política diz que, ao excluir a conta, tudo é apagado.
    db.prepare(`DELETE FROM tentativas WHERE chave IN (SELECT 'codigo-email:' || email FROM clientes WHERE id = ?1 AND (?2 IS NULL OR situacao = ?2))`).bind(id, situacao),
    db.prepare('DELETE FROM clientes WHERE id = ?1 AND (?2 IS NULL OR situacao = ?2)').bind(id, situacao),
  ]);
  return resultados.at(-1)!.meta.changes > 0;
}

export { COLUNAS as COLUNAS_DO_CLIENTE, deLinha as clienteDaLinha, type Linha as LinhaDoCliente };
