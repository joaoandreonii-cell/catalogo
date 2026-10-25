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
    expect(versoes(db)).toEqual([1]);
  });

  it('duas requisições ao mesmo tempo num banco vazio: as duas seguem, e a versão é aplicada uma vez só', async () => {
    const db = criarD1Falso();
    await Promise.all([prepararBanco(db), prepararBanco(db.outraConexao())]);
    expect(versoes(db)).toEqual([1]);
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
});
