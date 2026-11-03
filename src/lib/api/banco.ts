import type { BancoD1 } from './ambiente';

/**
 * O esquema do banco dos clientes, em versões (spec da fase 8, §7.1). Cada versão roda uma vez, numa transação, na primeira
 * requisição que encontra o banco atrás dela: ninguém precisa colar SQL no painel da Cloudflare. Uma versão nova entra no
 * fim da lista; uma versão que já foi ao ar nunca muda.
 *
 * O id do cliente é AUTOINCREMENT: o de um excluído nunca volta, então uma aba velha do painel não mexe num cliente novo.
 */
export const MIGRACOES: readonly (readonly string[])[] = [
  [
    `CREATE TABLE clientes (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      situacao TEXT NOT NULL CHECK (situacao IN ('pendente', 'ativo', 'bloqueado')),
      categoria TEXT CHECK (categoria IN ('lojista', 'atacado')),
      email TEXT NOT NULL UNIQUE,
      razao_social TEXT NOT NULL,
      nome_fantasia TEXT NOT NULL,
      cnpj TEXT NOT NULL,
      contato TEXT NOT NULL,
      cep TEXT NOT NULL,
      rua TEXT NOT NULL,
      numero TEXT NOT NULL,
      complemento TEXT NOT NULL,
      bairro TEXT NOT NULL,
      cidade TEXT NOT NULL,
      uf TEXT NOT NULL,
      email_confirmado_em INTEGER,
      criado_em INTEGER NOT NULL,
      alterado_em INTEGER NOT NULL,
      CHECK (situacao = 'pendente' OR categoria IS NOT NULL)
    )`,
  ],
  // Versão 2 (fase 8b2): as sessões do cliente (só o hash do token), os códigos por e-mail (só o HMAC) e as tentativas que
  // os limites contra abuso contam (spec da fase 8, §7.3, §7.4, §7.6 e §9).
  [
    `CREATE TABLE sessoes (
      hash TEXT PRIMARY KEY,
      cliente_id INTEGER NOT NULL REFERENCES clientes (id) ON DELETE CASCADE,
      criada_em INTEGER NOT NULL,
      expira_em INTEGER NOT NULL
    )`,
    'CREATE INDEX sessoes_por_cliente ON sessoes (cliente_id)',
    `CREATE TABLE codigos (
      email TEXT NOT NULL,
      finalidade TEXT NOT NULL CHECK (finalidade IN ('entrar', 'cadastro')),
      hmac TEXT NOT NULL,
      tentativas INTEGER NOT NULL DEFAULT 0,
      expira_em INTEGER NOT NULL,
      PRIMARY KEY (email, finalidade)
    )`,
    `CREATE TABLE tentativas (
      chave TEXT NOT NULL,
      instante INTEGER NOT NULL
    )`,
    'CREATE INDEX tentativas_por_chave ON tentativas (chave, instante)',
  ],
  // Versão 3 (fase 8c): a cópia de cada pedido que o cliente mandou, para o histórico dele (spec da fase 8, §8). O número é da loja
  // inteira e nunca volta (AUTOINCREMENT); o identificador, gerado no navegador, é um só por cliente: reenviar o mesmo pedido não
  // duplica. `unidades` e o total ficam em colunas para a lista não ler a cópia inteira.
  [
    `CREATE TABLE pedidos (
      numero INTEGER PRIMARY KEY AUTOINCREMENT,
      cliente_id INTEGER NOT NULL REFERENCES clientes (id) ON DELETE CASCADE,
      identificador TEXT NOT NULL,
      enviado_em INTEGER NOT NULL,
      unidades INTEGER NOT NULL,
      total_centavos INTEGER,
      sem_preco INTEGER NOT NULL,
      copia TEXT NOT NULL,
      UNIQUE (cliente_id, identificador)
    )`,
    'CREATE INDEX pedidos_por_cliente ON pedidos (cliente_id, numero)',
  ],
];

/** Os bancos já conferidos nesta instância da Function: a conferência custa duas consultas, e só a primeira requisição paga. */
const preparados = new WeakSet<BancoD1>();

async function versaoAtual(db: BancoD1): Promise<number> {
  return (await db.prepare('SELECT max(versao) AS versao FROM esquema').first<{ versao: number | null }>())?.versao ?? 0;
}

/** Deixa o banco na última versão do esquema. */
export async function prepararBanco(db: BancoD1): Promise<void> {
  if (preparados.has(db)) return;
  await db.prepare('CREATE TABLE IF NOT EXISTS esquema (versao INTEGER PRIMARY KEY)').run();
  for (let versao = (await versaoAtual(db)) + 1; versao <= MIGRACOES.length; versao++) {
    try {
      await db.batch([...MIGRACOES[versao - 1].map((sql) => db.prepare(sql)), db.prepare('INSERT INTO esquema (versao) VALUES (?)').bind(versao)]);
    } catch (e) {
      // Outra requisição pode ter aplicado a mesma versão ao mesmo tempo (a transação dela ganhou): confere antes de desistir.
      if ((await versaoAtual(db)) < versao) throw e;
    }
  }
  preparados.add(db);
}
