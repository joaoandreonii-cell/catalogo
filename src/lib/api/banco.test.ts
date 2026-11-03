import { createHash } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { MIGRACOES, prepararBanco } from './banco';
import { criarD1Falso } from './teste-d1';

const versoes = (db: ReturnType<typeof criarD1Falso>) => db.ler<{ versao: number }>('SELECT versao FROM esquema ORDER BY versao').map((l) => l.versao);

const inserir = (situacao: string, categoria: string | null, email = 'a@b.com') =>
  `INSERT INTO clientes (situacao, categoria, email, razao_social, nome_fantasia, cnpj, contato, cep, rua, numero, complemento, bairro, cidade, uf, criado_em, alterado_em)
   VALUES ('${situacao}', ${categoria === null ? 'NULL' : `'${categoria}'`}, '${email}', 'R', '', '11222333000181', 'C', '89665000', 'Rua', '1', '', 'Centro', 'Capinzal', 'SC', 0, 0)`;

describe('prepararBanco', () => {
  it('num banco vazio, aplica todas as versões do esquema e anota cada uma', async () => {
    const db = criarD1Falso();
    await prepararBanco(db);
    expect(versoes(db)).toEqual(MIGRACOES.map((_, i) => i + 1));
    expect(db.ler('SELECT name FROM sqlite_master WHERE type = ? AND name = ?', 'table', 'clientes')).toHaveLength(1);
  });

  it('com o mesmo banco, a segunda chamada não consulta nada; com outra conexão, só confere a versão', async () => {
    const db = criarD1Falso();
    await prepararBanco(db);
    const depois = db.consultas();
    await prepararBanco(db);
    expect(db.consultas()).toBe(depois);
    await prepararBanco(db.outraConexao());
    expect(db.consultas()).toBe(depois + 2);
    expect(versoes(db)).toEqual([1, 2, 3]);
  });

  it('duas requisições ao mesmo tempo num banco vazio: as duas seguem, e a versão é aplicada uma vez só', async () => {
    const db = criarD1Falso();
    await Promise.all([prepararBanco(db), prepararBanco(db.outraConexao())]);
    expect(versoes(db)).toEqual([1, 2, 3]);
  });

  it('a tabela de clientes recusa situação desconhecida, categoria desconhecida, cliente aprovado sem categoria e e-mail repetido', async () => {
    const db = criarD1Falso();
    await prepararBanco(db);
    await db.prepare(inserir('pendente', null)).run();
    await db.prepare(inserir('ativo', 'atacado', 'c@d.com')).run();
    await expect(db.prepare(inserir('sumido', 'lojista', 'e@f.com')).run()).rejects.toThrow('CHECK');
    await expect(db.prepare(inserir('ativo', 'varejo', 'e@f.com')).run()).rejects.toThrow('CHECK');
    await expect(db.prepare(inserir('ativo', null, 'e@f.com')).run()).rejects.toThrow('CHECK');
    await expect(db.prepare(inserir('pendente', null)).run()).rejects.toThrow('UNIQUE');
  });

  it('o id de um cliente excluído nunca volta', async () => {
    const db = criarD1Falso();
    await prepararBanco(db);
    await db.prepare(inserir('ativo', 'lojista')).run();
    await db.prepare('DELETE FROM clientes WHERE id = 1').run();
    expect((await db.prepare(inserir('ativo', 'lojista')).run()).meta.last_row_id).toBe(2);
  });

  it('a versão 1, que já foi ao ar na 8b1, nunca muda (uma mudança no esquema entra como versão nova)', () => {
    expect(createHash('sha256').update(MIGRACOES[0].join('\n')).digest('hex')).toBe('607920277114c6c09da236d78f386cba919808af69c75a5bfb2af8c543278bac');
  });

  it('a versão 2 cria as sessões, os códigos e as tentativas, e cada código é um só por e-mail e finalidade', async () => {
    const db = criarD1Falso();
    await prepararBanco(db);
    const tabelas = db.ler<{ name: string }>("SELECT name FROM sqlite_master WHERE type = 'table' ORDER BY name").map((t) => t.name);
    expect(tabelas).toEqual(expect.arrayContaining(['clientes', 'codigos', 'esquema', 'sessoes', 'tentativas']));
    const codigo = (finalidade: string) => db.prepare('INSERT INTO codigos (email, finalidade, hmac, expira_em) VALUES (?, ?, ?, ?)').bind('a@b.com', finalidade, 'x', 1).run();
    await codigo('entrar');
    await codigo('cadastro');
    await expect(codigo('entrar')).rejects.toThrow('UNIQUE');
    await expect(codigo('outra')).rejects.toThrow('CHECK');
  });

  it('a versão 3 cria os pedidos: o número nunca volta, e o identificador é um só por cliente', async () => {
    const db = criarD1Falso();
    await prepararBanco(db);
    await db.prepare(inserir('ativo', 'lojista')).run();
    await db.prepare(inserir('ativo', 'atacado', 'c@d.com')).run();
    const pedido = (cliente: number, identificador: string) =>
      db
        .prepare('INSERT INTO pedidos (cliente_id, identificador, enviado_em, unidades, total_centavos, sem_preco, copia) VALUES (?, ?, 0, 1, NULL, 1, ?)')
        .bind(cliente, identificador, '{}')
        .run();
    expect((await pedido(1, 'aaaa')).meta.last_row_id).toBe(1);
    await expect(pedido(1, 'aaaa')).rejects.toThrow('UNIQUE');
    expect((await pedido(2, 'aaaa')).meta.last_row_id).toBe(2);
    await db.prepare('DELETE FROM pedidos').run();
    expect((await pedido(1, 'bbbb')).meta.last_row_id).toBe(3);
  });
});
