import { describe, expect, it } from 'vitest';
import { criarD1Falso } from './teste-d1';

async function comTabela() {
  const db = criarD1Falso();
  await db.prepare('CREATE TABLE t (id INTEGER PRIMARY KEY, nome TEXT NOT NULL UNIQUE, ativo INTEGER)').run();
  return db;
}

describe('D1 de mentira', () => {
  it('run devolve as linhas mudadas e o id da última inserida; first, a primeira linha ou null', async () => {
    const db = await comTabela();
    const r = await db.prepare('INSERT INTO t (nome, ativo) VALUES (?, ?)').bind('a', true).run();
    expect(r.meta).toEqual({ changes: 1, last_row_id: 1 });
    expect(await db.prepare('SELECT nome, ativo FROM t WHERE id = ?').bind(1).first()).toEqual({ nome: 'a', ativo: 1 });
    expect(await db.prepare('SELECT nome FROM t WHERE id = ?').bind(99).first()).toBeNull();
    expect((await db.prepare('SELECT nome FROM t').all()).results).toEqual([{ nome: 'a' }]);
  });

  it('recusa undefined no bind, como o D1 de verdade', async () => {
    const db = await comTabela();
    await expect(db.prepare('INSERT INTO t (nome) VALUES (?)').bind(undefined as unknown as string).run()).rejects.toThrow('D1_TYPE_ERROR');
  });

  it('um batch que falha no meio não grava nada', async () => {
    const db = await comTabela();
    const inserir = (nome: string) => db.prepare('INSERT INTO t (nome) VALUES (?)').bind(nome);
    await expect(db.batch([inserir('a'), inserir('b'), inserir('a')])).rejects.toThrow('UNIQUE');
    expect(db.ler('SELECT * FROM t')).toEqual([]);
    expect((await db.batch([inserir('a'), inserir('b')])).map((r) => r.meta.changes)).toEqual([1, 1]);
    expect(db.ler<{ nome: string }>('SELECT nome FROM t ORDER BY id').map((l) => l.nome)).toEqual(['a', 'b']);
  });

  it('conta as consultas (o ler dos testes não conta) e outra conexão vê o mesmo banco', async () => {
    const db = await comTabela();
    await db.outraConexao().prepare('INSERT INTO t (nome) VALUES (?)').bind('x').run();
    db.ler('SELECT * FROM t');
    expect(await db.prepare('SELECT count(*) AS n FROM t').first()).toEqual({ n: 1 });
    expect(db.consultas()).toBe(3);
  });
});
