import { DatabaseSync, type SQLInputValue } from 'node:sqlite';
import type { BancoD1, ComandoD1, ResultadoD1, ValorD1 } from './ambiente';

export type D1Falso = BancoD1 & {
  /** Quantos comandos já rodaram: cada `first`, `all` e `run`, e cada comando de um `batch`. */
  consultas(): number;
  /** Outra "conexão" com o mesmo banco, para simular duas requisições ao mesmo tempo. */
  outraConexao(): BancoD1;
  /** Lê direto do banco, sem contar como consulta: só para os testes conferirem o que ficou gravado. */
  ler<T = Record<string, unknown>>(sql: string, ...valores: ValorD1[]): T[];
};

type ComandoFalso = ComandoD1 & { executar(): ResultadoD1 };

/**
 * Um D1 em memória sobre o SQLite do Node (só para os testes e o painel local), com as regras do D1 de verdade que a API
 * sente: `undefined` num `bind` é recusado, booleano vira 0 ou 1, e um `batch` que falha no meio não grava nada.
 */
export function criarD1Falso(opcoes: { latencia?: boolean } = {}): D1Falso {
  const banco = new DatabaseSync(':memory:');
  let consultas = 0;
  // O D1 de verdade leva alguns milissegundos por consulta, e requisições simultâneas se intercalam entre uma consulta e a seguinte.
  const pausa = () => (opcoes.latencia ? new Promise<void>((resolver) => setTimeout(resolver, 1)) : Promise.resolve());

  const converter = (valores: ValorD1[]): SQLInputValue[] =>
    valores.map((valor, i) => {
      if (valor === undefined) throw new Error(`D1_TYPE_ERROR: o valor ${i + 1} do bind é undefined`);
      return typeof valor === 'boolean' ? Number(valor) : valor;
    });

  function executar(sql: string, valores: ValorD1[]): ResultadoD1 {
    consultas += 1;
    const comando = banco.prepare(sql);
    const parametros = converter(valores);
    if (comando.columns().length > 0) {
      return { success: true, results: comando.all(...parametros) as Record<string, unknown>[], meta: { changes: 0, last_row_id: 0 } };
    }
    const r = comando.run(...parametros);
    return { success: true, results: [], meta: { changes: Number(r.changes), last_row_id: Number(r.lastInsertRowid) } };
  }

  function conexao(): BancoD1 {
    const preparar = (sql: string, valores: ValorD1[] = []): ComandoFalso => ({
      bind: (...novos) => preparar(sql, novos),
      first: async <T,>() => (await pausa(), (executar(sql, valores).results[0] as T | undefined) ?? null),
      all: async <T,>() => (await pausa(), executar(sql, valores) as ResultadoD1<T>),
      run: async () => (await pausa(), executar(sql, valores)),
      executar: () => executar(sql, valores),
    });
    return {
      prepare: (sql) => preparar(sql),
      batch: async (comandos) => {
        banco.exec('BEGIN');
        try {
          const resultados = comandos.map((comando) => (comando as ComandoFalso).executar());
          banco.exec('COMMIT');
          return resultados;
        } catch (e) {
          banco.exec('ROLLBACK');
          throw e;
        }
      },
    };
  }

  return {
    ...conexao(),
    consultas: () => consultas,
    outraConexao: conexao,
    ler: <T,>(sql: string, ...valores: ValorD1[]) => banco.prepare(sql).all(...converter(valores)) as T[],
  };
}
