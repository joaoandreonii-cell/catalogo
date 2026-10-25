# Fase 8b1: clientes no painel (Plano de implementação)

> **Para agentes:** SUB-SKILL OBRIGATÓRIA: use superpowers:subagent-driven-development (recomendado) ou superpowers:executing-plans para implementar este plano tarefa por tarefa. Os passos usam caixas (`- [ ]`) para acompanhar.

**Objetivo:** o painel ganha a tela "Clientes", com os pedidos de cadastro para aprovar (como Lojista ou Atacado) ou recusar, a lista dos clientes com busca, e a ficha para cadastrar quem já compra, corrigir dados, mudar a categoria, bloquear e excluir. Tudo grava num banco D1 da Cloudflare, na hora e sem Publicar. Aprovar, cadastrar e recusar mandam um e-mail pelo Resend. O site público não muda.

**Arquitetura:**
- **API:** seis Pages Functions novas em `functions/api/clientes/`, finas como as de hoje, chamam os tratadores de `src/lib/api/clientes.ts`. Elas exigem a sessão do painel.
- **Banco:**
  - `banco.ts` aplica o esquema do D1 sozinho, em versões, na primeira requisição;
  - `clientes-no-banco.ts` tem o SQL;
  - os testes e o painel local usam um D1 de mentira sobre o `node:sqlite` do Node.
- **Dados do cliente:** a validação fica em `src/lib/clientes/dados.ts`, sem zod, e serve à tela e ao servidor.
- **E-mails:**
  - `email.ts` manda pela API REST do Resend;
  - `emails-de-clientes.ts` monta o texto e o HTML;
  - o nome, o e-mail e o WhatsApp da loja vêm do `content/config.json`, que o deploy empacota com as Functions;
  - nos testes e no painel local, o Resend é de mentira, e os e-mails ficam numa caixa de saída em memória.
- **Painel:** a tela é cliente, como a do Histórico. Ela fala com a API por `api-clientes.ts`, e o menu mostra quantos pedidos esperam.

**Tecnologias:**
- Next.js 16 (export estático), React 19 e Tailwind 4;
- Vitest 5 com Testing Library, e Playwright 1.63 com axe;
- `node:sqlite`, do Node 24, só nos testes e no painel local.

Nada é instalado.

**Spec:** [docs/superpowers/specs/2026-10-22-fase-8-area-do-cliente-design.md](../specs/2026-10-22-fase-8-area-do-cliente-design.md):
- §7.1, §7.5, §7.6 e §7.9: a tela Clientes, os e-mails e a LGPD que vale para ela;
- **§7.12:** a divisão da 8b e os detalhes decididos neste plano, conferidos num protótipo.

O João aprovou a spec em 22/10/2026 e pediu o mínimo de intervenção. A divisão da 8b em três partes é decisão do agente (§5 e §7.12).

## Restrições globais

- **Idioma e estilo:** textos de tela, comentários, nomes, testes e commits em português do Brasil, no estilo do código vizinho.
- **Nenhuma dependência nova:** `package.json` e `package-lock.json` não mudam.
  - As Functions não carregam pacotes de fora, nem o zod: `src/lib/api/independencia.test.ts` confere isso.
  - O D1 de mentira usa o `node:sqlite` do Node. Ele avisa "ExperimentalWarning: SQLite is an experimental feature" nos testes: é esperado.
- **O site público não muda nesta fase.** Nenhuma página fora de `/admin` muda, e `content/` não muda.
- **A guarda `src/lib/precos/isolamento.test.ts` continua valendo:**
  - o código novo que importa de `src/lib/precos/` fica em `src/lib/api/`, `src/lib/painel/` e `src/componentes/painel/`, que já podem;
  - `src/lib/clientes/` não importa nada de preços.
- **Barra invertida:** arquivo com regex ou `\n` se edita com a ferramenta de edição de arquivos, nunca com `sed` ou `node -e` no Bash, porque as barras se perdem.
  - Os blocos `diff` deste plano entram com `git apply`.
  - No Bash, não rode `python` sem arquivo: ele trava esperando o teclado.
- **Tipos:**
  - Rode `npx tsc --noEmit` ao fim de toda tarefa: o vitest não confere tipos.
  - Depois de editar um e2e, rode o `tsc` de novo: o `next build` confere os tipos de `e2e/`.
- **Testes e carga da máquina:**
  - Não rode duas suítes ao mesmo tempo.
  - Os e2e rodam sempre com `--workers=4`.
  - Se um teste de tela falhar por tempo, com `ERR_ABORTED` ou com `net::ERR_NETWORK_IO_SUSPENDED`, é a máquina: rode o que falhou de novo, sozinho.
- **O `npm run conferir`** passa de 13 para **14 conferências** (Task 8).
- **Merge na `main` e `git push` só com o OK do João:** o push publica o site.
- **O agente nunca cria conta, banco, chave nem segredo,** e nunca recebe senha, chave ou código. O banco D1 e a chave do Resend o João cria com o passo a passo de `docs/operacao.md` (seção 11), e os valores vão direto para a Cloudflare.

## Foco da revisão

1. **Um pedido que mudou em outra aba ou em outro aparelho.** Aprovar o que já foi aprovado, recusar o que virou cliente, bloquear o que já está bloqueado ou excluir o que já sumiu: tem de dar 409 ou 404 com a frase para a pessoa, nunca apagar nem mudar o cliente errado. São os testes de `clientes.test.ts` (Task 5), "recusar" e "a recusa do servidor…" (Task 6), e o "AUTOINCREMENT" (Task 1).
2. **O e-mail que não sai** (sem chave, limite do dia, Resend fora do ar). A ação vale do mesmo jeito, e a tela diz "O e-mail não foi enviado; avise o cliente pelo WhatsApp.". O registro de erro não leva dado do cliente. São os testes "se o e-mail não sai…" (Task 5), "recusa do Resend…" (Task 3) e "Recusar… pede confirmação…" (Task 6).
3. **O que a pessoa digita** (e-mail em maiúsculas, CNPJ com pontuação, o alfanumérico, CEP com hífen, quebra de linha, texto enorme) é conferido igual no navegador e no servidor. O que vai para o HTML do e-mail sai escapado. São os testes de `dados.test.ts` (Task 2), "o que o cliente digitou nunca vira HTML" (Task 3) e "os POST exigem…" (Task 5).
4. **Sem o banco ligado** (prévias, ou antes de o João criar o D1), a tela diz o que falta, e o resto do painel funciona. Sem a chave do Resend, a tela avisa que os e-mails não saem. São os testes "sem o banco ligado…" e "com os e-mails desligados…" (Task 6), "sem o banco ligado (prévia…)" (Task 5) e o do menu sem número (Task 6).
5. **O menu do celular com 7 telas** em 304 px: nenhum rótulo pode passar da largura da sua tela. É o teste de `layout.spec.ts` (Task 8), medido no navegador.

---

## Antes de começar

- [ ] Atualize a `main`, confira o que entrou desde o plano e crie a branch:

```bash
cd "C:/APPs/PACCE COLEIRAS/catalogo"
git switch main
git fetch
git pull --ff-only
git log --oneline 390a330..HEAD
git switch -c fase-8b1-clientes-no-painel
```

Esperado: depois de `390a330` (o plano foi conferido sobre ele), só o commit deste plano e, talvez, commits "Painel: …". Se aparecer outro commit de código, leia o que ele muda antes de seguir: os `diff` deste plano podem não entrar.

- [ ] Rode o ponto de partida:

```bash
npx tsc --noEmit
npx vitest run
```

Esperado: `tsc` sem saída; `Test Files  168 passed (168)` e `Tests  1604 passed (1604)`.

---

### Task 1: o banco D1 e o esquema que se aplica sozinho

O D1 entra no `Ambiente` como o KV entrou: uma interface só com o que a API usa. O esquema fica numa lista de versões. `prepararBanco` cria a tabela `esquema`, lê a última versão aplicada e roda as que faltam, cada uma numa transação (`batch`). Se duas requisições chegam juntas num banco vazio, a segunda falha na transação, vê a versão já aplicada e segue. O D1 de mentira, sobre o `node:sqlite`, recusa `undefined` como o D1 de verdade (`D1_TYPE_ERROR`) e desfaz um `batch` que falha no meio.

**Arquivos:**
- Modificar: `src/lib/api/ambiente.ts`
- Criar: `src/lib/api/banco.ts`, `src/lib/api/teste-d1.ts`
- Testes: `src/lib/api/banco.test.ts`, `src/lib/api/teste-d1.test.ts`

**Interfaces:**
- Produz:
  - em `ambiente.ts`: `ValorD1`, `ResultadoD1<T>`, `ComandoD1` (`bind`, `first`, `all`, `run`), `BancoD1` (`prepare`, `batch`) e `Ambiente.DB?: BancoD1`;
  - em `banco.ts`: `MIGRACOES` e `prepararBanco(db: BancoD1): Promise<void>`;
  - em `teste-d1.ts`: `criarD1Falso(): D1Falso`, com `consultas()`, `outraConexao()` e `ler(sql, ...valores)`.
- **A tabela `clientes`:**
  - `id INTEGER PRIMARY KEY AUTOINCREMENT`;
  - `situacao`: `pendente`, `ativo` ou `bloqueado`;
  - `categoria`: `lojista`, `atacado` ou nula, e obrigatória fora de `pendente`;
  - `email`, único;
  - os 11 campos de dados (`razao_social`, `nome_fantasia`, `cnpj`, `contato`, `cep`, `rua`, `numero`, `complemento`, `bairro`, `cidade`, `uf`);
  - `email_confirmado_em`, `criado_em` e `alterado_em`, em milissegundos.

- [ ] **Passo 1: escreva os testes**

`src/lib/api/teste-d1.test.ts`:

````ts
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
````

`src/lib/api/banco.test.ts`:

````ts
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
````

- [ ] **Passo 2: rode e veja falhar**

```bash
npx vitest run src/lib/api/teste-d1.test.ts src/lib/api/banco.test.ts
```

Esperado: `Test Files  2 failed (2)`, com `Error: Cannot find module './banco'` e `Error: Cannot find module './teste-d1'`.

- [ ] **Passo 3: os tipos do D1 no ambiente, o D1 de mentira e o esquema**

````diff
diff --git a/src/lib/api/ambiente.ts b/src/lib/api/ambiente.ts
index a0226fa..0c31ef8 100644
--- a/src/lib/api/ambiente.ts
+++ b/src/lib/api/ambiente.ts
@@ -5,6 +5,27 @@ export interface ArmazemChaveValor {
   delete(chave: string): Promise<void>;
 }
 
+/** Um valor que o D1 aceita num `bind`. `undefined` não vale: o D1 de verdade recusa com `D1_TYPE_ERROR`. */
+export type ValorD1 = string | number | boolean | null;
+
+/** O resultado de um comando do D1 (só o que a API usa). Num `SELECT`, `results` traz as linhas; numa gravação, vem vazio. */
+export type ResultadoD1<T = Record<string, unknown>> = { success: boolean; results: T[]; meta: { changes: number; last_row_id: number } };
+
+/** Um comando preparado do D1 (só o que a API usa). */
+export interface ComandoD1 {
+  bind(...valores: ValorD1[]): ComandoD1;
+  /** A primeira linha, ou `null` quando não há nenhuma. */
+  first<T = Record<string, unknown>>(): Promise<T | null>;
+  all<T = Record<string, unknown>>(): Promise<ResultadoD1<T>>;
+  run(): Promise<ResultadoD1>;
+}
+
+/** O banco D1 da Cloudflare (spec da fase 8, §7.1), só com o que a API usa. `batch` roda os comandos numa transação só. */
+export interface BancoD1 {
+  prepare(sql: string): ComandoD1;
+  batch(comandos: ComandoD1[]): Promise<ResultadoD1[]>;
+}
+
 /** Segredos e ligações configurados na Cloudflare (spec §13). Nada disso entra no repositório. */
 export type Ambiente = {
   ADMIN_SENHA_HASH?: string;
@@ -15,6 +36,8 @@ export type Ambiente = {
   GITHUB_BRANCH?: string;
   GITHUB_API_URL?: string;
   LIMITES?: ArmazemChaveValor;
+  /** O banco dos clientes (fase 8b), ligado só em Produção: nas prévias, a área do cliente responde que falta configurar. */
+  DB?: BancoD1;
 };
 
 export type FetchApi = (entrada: string, init?: RequestInit & { duplex?: 'half' }) => Promise<Response>;
````

`src/lib/api/teste-d1.ts` (o `columns()` do `node:sqlite` separa a leitura, que devolve linhas, da gravação, que devolve `changes` e o id):

````ts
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
export function criarD1Falso(): D1Falso {
  const banco = new DatabaseSync(':memory:');
  let consultas = 0;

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
      first: async <T,>() => (executar(sql, valores).results[0] as T | undefined) ?? null,
      all: async <T,>() => executar(sql, valores) as ResultadoD1<T>,
      run: async () => executar(sql, valores),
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
````

`src/lib/api/banco.ts`:

````ts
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
````

- [ ] **Passo 4: rode e veja passar**

```bash
npx vitest run src/lib/api/teste-d1.test.ts src/lib/api/banco.test.ts
npx tsc --noEmit
```

Esperado: `Test Files  2 passed (2)` e `Tests  9 passed (9)`; `tsc` sem saída.

- [ ] **Passo 5: commit**

```bash
git add src/lib/api/ambiente.ts src/lib/api/banco.ts src/lib/api/banco.test.ts src/lib/api/teste-d1.ts src/lib/api/teste-d1.test.ts
git commit -m "feat: banco D1 dos clientes com esquema aplicado sozinho e um D1 de mentira para os testes"
```

---

### Task 2: os dados do cadastro do cliente

Os 12 campos da §7.2 numa lista (`CAMPOS_DO_CLIENTE`), com o rótulo, se é obrigatório, o tamanho máximo, o exemplo em cinza e o `autocomplete` (a 8b2 usa no site). A validação dá uma frase por campo. O CNPJ usa o `cnpjValido` do pedido, que aceita o alfanumérico. `normalizarDadosDoCliente` dá a forma guardada; `lerDadosDoCliente` confere o que chegou na API (um objeto só com os 12 campos, todos texto). Nada de zod: as Functions também usam este arquivo.

**Arquivos:**
- Criar: `src/lib/clientes/dados.ts`, `src/lib/clientes/teste-clientes.ts`
- Testes: `src/lib/clientes/dados.test.ts`

**Interfaces:**
- Consome: `cnpjValido`, `formatarCnpj` e `normalizarCnpj` (`src/lib/pedido/cnpj.ts`); `UFS` (`src/lib/pedido/lojista.ts`).
- Produz:
  - `DadosDoCliente`, `CampoDoCliente`, `ErrosDoCliente` e `DescricaoDoCampo`;
  - `CAMPOS_DO_CLIENTE` e `clienteVazio()`;
  - `normalizarDadosDoCliente(d)` e `validarDadosDoCliente(d): ErrosDoCliente`;
  - `lerDadosDoCliente(valor: unknown): DadosDoCliente | null`;
  - `formatarCep`, `nomeDeExibicao`, `enderecoEmLinha` e `dadosParaMostrar`.
- Para os testes, `teste-clientes.ts` tem:
  - `CLIENTE_VALIDO`, com pontuação e um e-mail em maiúsculas com espaço no fim;
  - `outroCliente(mudanca?)`, com outro e-mail e outro CNPJ.

- [ ] **Passo 1: escreva o teste e os dados de exemplo**

`src/lib/clientes/teste-clientes.ts`:

````ts
import type { DadosDoCliente } from './dados';

/** Um cadastro completo e válido, como alguém digitaria (com pontuação e espaços), só para os testes. */
export const CLIENTE_VALIDO: DadosDoCliente = {
  razaoSocial: 'Agropecuária Boa Vista Ltda',
  nomeFantasia: 'Boa Vista Agro',
  cnpj: '11.222.333/0001-81',
  contato: 'Maria Souza',
  email: 'Compras@BoaVista.com.br ',
  cep: '89665-000',
  rua: 'Rua Fortunato Melotto',
  numero: '297',
  complemento: '',
  bairro: 'Centro',
  cidade: 'Capinzal',
  uf: 'SC',
};

/** Outro cadastro válido, com outro e-mail; `mudanca` troca o que o teste precisar. */
export function outroCliente(mudanca: Partial<DadosDoCliente> = {}): DadosDoCliente {
  return {
    ...CLIENTE_VALIDO,
    razaoSocial: 'Pet Shop Exemplo Ltda',
    nomeFantasia: '',
    cnpj: '11.444.777/0001-61',
    contato: 'João Lima',
    email: 'joao@petexemplo.com.br',
    cidade: 'Chapecó',
    ...mudanca,
  };
}
````

`src/lib/clientes/dados.test.ts`:

````ts
import { describe, expect, it } from 'vitest';
import {
  CAMPOS_DO_CLIENTE,
  clienteVazio,
  dadosParaMostrar,
  enderecoEmLinha,
  lerDadosDoCliente,
  nomeDeExibicao,
  normalizarDadosDoCliente,
  validarDadosDoCliente,
  type DadosDoCliente,
} from './dados';
import { CLIENTE_VALIDO } from './teste-clientes';

describe('dados do cliente', () => {
  it('os 12 campos, na ordem da tela; só nome fantasia e complemento são opcionais', () => {
    expect(CAMPOS_DO_CLIENTE.map((c) => c.campo)).toEqual(Object.keys(clienteVazio()));
    expect(CAMPOS_DO_CLIENTE.filter((c) => !c.obrigatorio).map((c) => c.campo)).toEqual(['nomeFantasia', 'complemento']);
  });

  it('um cadastro completo não tem erros; vazio, cada obrigatório diz o que falta', () => {
    expect(validarDadosDoCliente(CLIENTE_VALIDO)).toEqual({});
    expect(validarDadosDoCliente(clienteVazio())).toEqual({
      razaoSocial: 'Informe a razão social.',
      cnpj: 'Informe o CNPJ.',
      contato: 'Informe o nome do contato.',
      email: 'Informe o e-mail.',
      cep: 'Informe o CEP.',
      rua: 'Informe a rua.',
      numero: 'Informe o número (ou S/N).',
      bairro: 'Informe o bairro.',
      cidade: 'Informe a cidade.',
      uf: 'Escolha a UF.',
    });
  });

  it('confere CNPJ (inclusive o alfanumérico), e-mail, CEP e UF', () => {
    const com = (mudanca: Partial<DadosDoCliente>) => validarDadosDoCliente({ ...CLIENTE_VALIDO, ...mudanca });
    expect(com({ cnpj: '11.222.333/0001-82' })).toEqual({ cnpj: 'CNPJ inválido. Confira os números e as letras.' });
    expect(com({ cnpj: '12.ABC.345/01DE-35' })).toEqual({});
    for (const email of ['maria', 'maria@', 'maria@empresa', 'maria @empresa.com', 'maria@empresa.', '@empresa.com']) {
      expect([email, com({ email }).email]).toEqual([email, 'E-mail inválido. Confira o @ e o domínio, como em nome@empresa.com.br.']);
    }
    expect(com({ cep: '8966-500' })).toEqual({ cep: 'CEP inválido: são 8 números.' });
    expect(com({ cep: '89665000' })).toEqual({});
    expect(com({ uf: 'XX' })).toEqual({ uf: 'Escolha a UF.' });
    expect(com({ uf: 'sc' })).toEqual({});
  });

  it('recusa texto comprido demais e quebra de linha ou caractere de controle', () => {
    const com = (mudanca: Partial<DadosDoCliente>) => validarDadosDoCliente({ ...CLIENTE_VALIDO, ...mudanca });
    expect(com({ razaoSocial: 'x'.repeat(121) })).toEqual({ razaoSocial: 'Use no máximo 120 caracteres.' });
    expect(com({ razaoSocial: `  ${'x'.repeat(120)}  ` })).toEqual({});
    expect(com({ contato: 'Maria\nSouza' })).toEqual({ contato: 'Tire as quebras de linha e os caracteres especiais.' });
    expect(com({ complemento: 'Sala\u00002' })).toEqual({ complemento: 'Tire as quebras de linha e os caracteres especiais.' });
  });

  it('normaliza para guardar: aparado, e-mail em minúsculas, CNPJ e CEP sem pontuação, UF em maiúsculas', () => {
    expect(normalizarDadosDoCliente({ ...CLIENTE_VALIDO, razaoSocial: '  Boa Vista  ', uf: 'sc' })).toEqual({
      ...CLIENTE_VALIDO,
      razaoSocial: 'Boa Vista',
      email: 'compras@boavista.com.br',
      cnpj: '11222333000181',
      cep: '89665000',
      uf: 'SC',
    });
  });

  it('lê da API só um objeto com os 12 campos de texto', () => {
    expect(lerDadosDoCliente(CLIENTE_VALIDO)).toEqual(CLIENTE_VALIDO);
    expect(lerDadosDoCliente({ ...CLIENTE_VALIDO, extra: 'x' })).toBeNull();
    expect(lerDadosDoCliente({ ...CLIENTE_VALIDO, numero: 297 })).toBeNull();
    const { uf: _uf, ...semUf } = CLIENTE_VALIDO;
    expect(lerDadosDoCliente(semUf)).toBeNull();
    for (const valor of [null, 'texto', [], 1]) expect(lerDadosDoCliente(valor)).toBeNull();
  });

  it('mostra o nome de exibição, o endereço numa linha e o CNPJ e o CEP com pontuação', () => {
    const guardado = normalizarDadosDoCliente(CLIENTE_VALIDO);
    expect(nomeDeExibicao(guardado)).toBe('Boa Vista Agro');
    expect(nomeDeExibicao({ ...guardado, nomeFantasia: '' })).toBe('Agropecuária Boa Vista Ltda');
    expect(enderecoEmLinha(guardado)).toBe('Rua Fortunato Melotto, 297 - Centro - Capinzal/SC - CEP 89665-000');
    expect(enderecoEmLinha({ ...guardado, complemento: 'Sala 2' })).toBe('Rua Fortunato Melotto, 297 - Sala 2 - Centro - Capinzal/SC - CEP 89665-000');
    expect(dadosParaMostrar(guardado)).toMatchObject({ cnpj: '11.222.333/0001-81', cep: '89665-000' });
  });
});
````

- [ ] **Passo 2: rode e veja falhar**

```bash
npx vitest run src/lib/clientes/dados.test.ts
```

Esperado: `Test Files  1 failed (1)`, com `Error: Cannot find module './dados'`.

- [ ] **Passo 3: implemente `src/lib/clientes/dados.ts`**

`src/lib/clientes/dados.ts`:

````ts
import { cnpjValido, formatarCnpj, normalizarCnpj } from '../pedido/cnpj';
import { UFS } from '../pedido/lojista';

/**
 * Os dados do cadastro definitivo de um cliente (spec da fase 8, §7.2). Nome fantasia e complemento são opcionais; o resto
 * é obrigatório, também quando a loja cadastra pelo painel. Sem zod: a API (Pages Functions) também usa este arquivo.
 */
export type DadosDoCliente = {
  razaoSocial: string;
  nomeFantasia: string;
  cnpj: string;
  contato: string;
  email: string;
  cep: string;
  rua: string;
  numero: string;
  complemento: string;
  bairro: string;
  cidade: string;
  uf: string;
};
export type CampoDoCliente = keyof DadosDoCliente;
export type ErrosDoCliente = Partial<Record<CampoDoCliente, string>>;

export type DescricaoDoCampo = {
  campo: CampoDoCliente;
  rotulo: string;
  obrigatorio: boolean;
  /** Quantos caracteres a caixa aceita (o CNPJ e o CEP contam a pontuação). */
  maximo: number;
  /** O exemplo em cinza dentro da caixa, como no formulário do pedido. */
  exemplo?: string;
  autoComplete: string;
  inputMode?: 'email' | 'numeric';
};

/** Os campos na ordem da tela: o primeiro com erro recebe o foco. */
export const CAMPOS_DO_CLIENTE: readonly DescricaoDoCampo[] = [
  { campo: 'razaoSocial', rotulo: 'Razão social', obrigatorio: true, maximo: 120, exemplo: 'Ex.: Agropecuária Boa Vista Ltda', autoComplete: 'organization' },
  { campo: 'nomeFantasia', rotulo: 'Nome fantasia', obrigatorio: false, maximo: 120, exemplo: 'Ex.: Boa Vista Agro', autoComplete: 'off' },
  { campo: 'cnpj', rotulo: 'CNPJ', obrigatorio: true, maximo: 18, exemplo: 'Ex.: 12.345.678/0001-90', autoComplete: 'off' },
  { campo: 'contato', rotulo: 'Contato', obrigatorio: true, maximo: 80, exemplo: 'Ex.: Maria Souza', autoComplete: 'name' },
  { campo: 'email', rotulo: 'E-mail', obrigatorio: true, maximo: 254, exemplo: 'Ex.: compras@boavista.com.br', autoComplete: 'email', inputMode: 'email' },
  { campo: 'cep', rotulo: 'CEP', obrigatorio: true, maximo: 9, exemplo: 'Ex.: 89665-000', autoComplete: 'postal-code', inputMode: 'numeric' },
  { campo: 'rua', rotulo: 'Rua', obrigatorio: true, maximo: 120, exemplo: 'Ex.: Rua Fortunato Melotto', autoComplete: 'address-line1' },
  { campo: 'numero', rotulo: 'Número', obrigatorio: true, maximo: 20, exemplo: 'Ex.: 297 ou S/N', autoComplete: 'off' },
  { campo: 'complemento', rotulo: 'Complemento', obrigatorio: false, maximo: 80, exemplo: 'Ex.: Sala 2', autoComplete: 'address-line2' },
  { campo: 'bairro', rotulo: 'Bairro', obrigatorio: true, maximo: 80, exemplo: 'Ex.: Centro', autoComplete: 'address-level3' },
  { campo: 'cidade', rotulo: 'Cidade', obrigatorio: true, maximo: 80, exemplo: 'Ex.: Chapecó', autoComplete: 'address-level2' },
  { campo: 'uf', rotulo: 'UF', obrigatorio: true, maximo: 2, autoComplete: 'address-level1' },
];

const NOMES_DOS_CAMPOS = CAMPOS_DO_CLIENTE.map((c) => c.campo);

const FALTANDO: Record<CampoDoCliente, string> = {
  razaoSocial: 'Informe a razão social.',
  nomeFantasia: '',
  cnpj: 'Informe o CNPJ.',
  contato: 'Informe o nome do contato.',
  email: 'Informe o e-mail.',
  cep: 'Informe o CEP.',
  rua: 'Informe a rua.',
  numero: 'Informe o número (ou S/N).',
  complemento: '',
  bairro: 'Informe o bairro.',
  cidade: 'Informe a cidade.',
  uf: 'Escolha a UF.',
};

export function clienteVazio(): DadosDoCliente {
  return { razaoSocial: '', nomeFantasia: '', cnpj: '', contato: '', email: '', cep: '', rua: '', numero: '', complemento: '', bairro: '', cidade: '', uf: '' };
}

/** Como os dados ficam guardados: sem espaços nas pontas, o e-mail em minúsculas, o CNPJ e o CEP sem pontuação. */
export function normalizarDadosDoCliente(dados: DadosDoCliente): DadosDoCliente {
  const aparados = Object.fromEntries(NOMES_DOS_CAMPOS.map((campo) => [campo, dados[campo].trim()])) as DadosDoCliente;
  return {
    ...aparados,
    email: aparados.email.toLowerCase(),
    cnpj: normalizarCnpj(aparados.cnpj),
    cep: aparados.cep.replace(/\D/g, ''),
    uf: aparados.uf.toUpperCase(),
  };
}

const EMAIL = /^[^\s@]+@[^\s@.]+(?:\.[^\s@.]+)+$/;
const CONTROLE = /[\u0000-\u001f\u007f]/;

/** Os erros de cada campo (vazio quando está tudo certo), com a mensagem que a tela mostra. */
export function validarDadosDoCliente(dados: DadosDoCliente): ErrosDoCliente {
  const erros: ErrosDoCliente = {};
  const normais = normalizarDadosDoCliente(dados);
  for (const { campo, obrigatorio, maximo } of CAMPOS_DO_CLIENTE) {
    const valor = dados[campo].trim();
    if (CONTROLE.test(valor)) erros[campo] = 'Tire as quebras de linha e os caracteres especiais.';
    else if (valor.length > maximo) erros[campo] = `Use no máximo ${maximo} caracteres.`;
    else if (obrigatorio && valor === '') erros[campo] = FALTANDO[campo];
  }
  if (!erros.cnpj && !cnpjValido(normais.cnpj)) erros.cnpj = 'CNPJ inválido. Confira os números e as letras.';
  if (!erros.email && !EMAIL.test(normais.email)) erros.email = 'E-mail inválido. Confira o @ e o domínio, como em nome@empresa.com.br.';
  if (!erros.cep && !/^\d{8}$/.test(normais.cep)) erros.cep = 'CEP inválido: são 8 números.';
  if (!erros.uf && !(UFS as readonly string[]).includes(normais.uf)) erros.uf = 'Escolha a UF.';
  return erros;
}

/** Lê os dados que chegaram na API: um objeto só com os 12 campos, todos texto. Qualquer outra coisa dá `null`. */
export function lerDadosDoCliente(valor: unknown): DadosDoCliente | null {
  if (typeof valor !== 'object' || valor === null || Array.isArray(valor)) return null;
  const chaves = Object.keys(valor);
  if (chaves.length !== NOMES_DOS_CAMPOS.length || !NOMES_DOS_CAMPOS.every((campo) => typeof (valor as Record<string, unknown>)[campo] === 'string')) return null;
  return Object.fromEntries(NOMES_DOS_CAMPOS.map((campo) => [campo, (valor as Record<string, string>)[campo]])) as DadosDoCliente;
}

/** "89665000" → "89665-000". */
export function formatarCep(cep: string): string {
  const numeros = cep.replace(/\D/g, '');
  return numeros.length === 8 ? `${numeros.slice(0, 5)}-${numeros.slice(5)}` : cep.trim();
}

/** O nome que o site mostra: o nome fantasia, ou a razão social quando não há. */
export function nomeDeExibicao(dados: DadosDoCliente): string {
  return dados.nomeFantasia.trim() || dados.razaoSocial.trim();
}

/** "Rua Fortunato Melotto, 297 - Sala 2 - Centro - Capinzal/SC - CEP 89665-000" */
export function enderecoEmLinha(dados: DadosDoCliente): string {
  const rua = `${dados.rua.trim()}, ${dados.numero.trim()}`;
  return [rua, dados.complemento.trim(), dados.bairro.trim(), `${dados.cidade.trim()}/${dados.uf}`, `CEP ${formatarCep(dados.cep)}`].filter(Boolean).join(' - ');
}

/** Os dados como a tela mostra: CNPJ e CEP com pontuação. */
export function dadosParaMostrar(dados: DadosDoCliente): DadosDoCliente {
  return { ...dados, cnpj: formatarCnpj(dados.cnpj), cep: formatarCep(dados.cep) };
}
````

- [ ] **Passo 4: rode e veja passar**

```bash
npx vitest run src/lib/clientes/dados.test.ts
npx tsc --noEmit
```

Esperado: `Test Files  1 passed (1)` e `Tests  7 passed (7)`; `tsc` sem saída.

- [ ] **Passo 5: commit**

```bash
git add src/lib/clientes
git commit -m "feat: os dados do cadastro do cliente, com a validação e a forma de guardar (sem zod, para a API usar)"
```

---

### Task 3: os e-mails pelo Resend

`enviarEmail` faz um POST na API REST do Resend (`https://api.resend.com/emails`). Ele leva a chave `RESEND_API_KEY` e manda o e-mail com:
- o remetente `<nome da loja> <catalogo@pacce.com.br>`;
- o "responder para" do e-mail da loja;
- texto e HTML.

`enviarEmail` nunca lança:
- sem chave, devolve "falhou" e não chama a rede;
- com recusa, devolve "falhou";
- sem rede, devolve "falhou".

O registro de erro leva só o motivo.

Os três e-mails desta fase são montados em `emails-de-clientes.ts`: aprovação, boas-vindas (cadastro pelo painel) e recusa. O HTML escapa o que o cliente digitou.

As Functions passam a saber da loja por `Dependencias.loja`:
- **No deploy:** vem do `content/config.json`, que o wrangler empacota (conferido; §7.12).
- **Nos testes:** vem de `LOJA_DE_TESTE`.
- **No painel local:** vem do `config.json` do repositório de mentira.

**Arquivos:**
- Modificar: `src/lib/api/ambiente.ts`, `src/lib/api/teste-api.ts`, `scripts/painel/servidor.ts`, `src/lib/pedido/whatsapp.ts`
- Criar: `src/lib/api/email.ts`, `src/lib/api/emails-de-clientes.ts`, `src/lib/api/teste-email.ts`
- Testes: `src/lib/api/email.test.ts`, `src/lib/api/emails-de-clientes.test.ts`

**Interfaces:**
- Consome: `nomeDeExibicao`, `CLIENTE_VALIDO` e `normalizarDadosDoCliente` (Task 2).
- Produz:
  - `Ambiente.RESEND_API_KEY?`, `LojaDaApi` e `Dependencias.loja`;
  - `URL_DO_RESEND`, `ENDERECO_DE_ENVIO`, `Email` e `ResultadoDoEnvio` (`'enviado' | 'falhou'`);
  - `emailLigado(env)` e `enviarEmail(deps, email)`;
  - `ContextoDoEmail` (`{ loja, origem }`), `escaparHtml`, `emailDeAprovacao`, `emailDeBoasVindas` e `emailDeRecusa`;
  - `formatarWhatsapp(numero)`, que transforma `"554935552636"` em `"(49) 3555-2636"`;
  - para os testes: `LOJA_DE_TESTE` e `criarResendFalso(chave)`, com `fetch`, `enviados()` e `recusarAsProximas(n)`.

- [ ] **Passo 1: escreva os testes**

`src/lib/api/email.test.ts`:

````ts
import { afterEach, describe, expect, it, vi } from 'vitest';
import { emailLigado, enviarEmail, URL_DO_RESEND, type Email } from './email';
import { criarAmbienteDeTeste } from './teste-api';
import { criarResendFalso } from './teste-email';

const EMAIL: Email = { para: 'maria@boavista.com.br', assunto: 'Assunto', texto: 'Texto', html: '<p>Texto</p>' };

/** `null` deixa o ambiente sem a chave do Resend. */
async function ambiente(chave: string | null = 'chave-de-teste') {
  const resend = criarResendFalso('chave-de-teste');
  const amb = await criarAmbienteDeTeste(chave === null ? {} : { RESEND_API_KEY: chave }, resend.fetch);
  return { ...amb, resend };
}

describe('enviarEmail', () => {
  afterEach(() => vi.restoreAllMocks());

  it('manda pelo Resend: do endereço da loja, para o cliente, com resposta para o e-mail da loja', async () => {
    const { deps, resend } = await ambiente();
    expect(await enviarEmail(deps, EMAIL)).toBe('enviado');
    expect(resend.enviados()).toEqual([
      { from: 'Loja de Teste <catalogo@pacce.com.br>', to: ['maria@boavista.com.br'], reply_to: 'loja@loja.test', subject: 'Assunto', text: 'Texto', html: '<p>Texto</p>' },
    ]);
  });

  it('sem a chave, não chama a rede e devolve "falhou"', async () => {
    const { deps } = await ambiente(null);
    const rede = vi.spyOn(deps, 'fetch');
    vi.spyOn(console, 'error').mockImplementation(() => {});
    expect(await enviarEmail(deps, EMAIL)).toBe('falhou');
    expect(rede).not.toHaveBeenCalled();
    expect(emailLigado(deps.env)).toBe(false);
  });

  it('recusa do Resend, chave errada ou rede fora: "falhou", e o registro de erro não tem dado do cliente', async () => {
    const erros = vi.spyOn(console, 'error').mockImplementation(() => {});
    const { deps, resend } = await ambiente();
    resend.recusarAsProximas(1);
    expect(await enviarEmail(deps, EMAIL)).toBe('falhou');
    const errada = await ambiente('outra-chave');
    expect(await enviarEmail(errada.deps, EMAIL)).toBe('falhou');
    const semRede = await criarAmbienteDeTeste({ RESEND_API_KEY: 'x' }, () => Promise.reject(new TypeError('fetch failed')));
    expect(await enviarEmail(semRede.deps, EMAIL)).toBe('falhou');
    expect(erros.mock.calls.map((c) => String(c[0]))).toEqual([
      'E-mail não enviado: o Resend respondeu 429.',
      'E-mail não enviado: o Resend respondeu 401.',
      'E-mail não enviado: TypeError.',
    ]);
    expect(resend.enviados()).toEqual([]);
  });

  it('o nome da loja no remetente perde o que quebraria o endereço', async () => {
    const { deps, resend } = await ambiente();
    deps.loja = { ...deps.loja, nome: 'Loja "Boa" <Vista>' };
    await enviarEmail(deps, EMAIL);
    expect(resend.enviados()[0].from).toBe('Loja Boa Vista <catalogo@pacce.com.br>');
    expect(URL_DO_RESEND).toBe('https://api.resend.com/emails');
  });
});
````

`src/lib/api/emails-de-clientes.test.ts`:

````ts
import { describe, expect, it } from 'vitest';
import { normalizarDadosDoCliente } from '../clientes/dados';
import { CLIENTE_VALIDO } from '../clientes/teste-clientes';
import { formatarWhatsapp } from '../pedido/whatsapp';
import { emailDeAprovacao, emailDeBoasVindas, emailDeRecusa, escaparHtml } from './emails-de-clientes';
import { LOJA_DE_TESTE } from './teste-api';

const CLIENTE = normalizarDadosDoCliente(CLIENTE_VALIDO);
const CONTEXTO = { loja: LOJA_DE_TESTE, origem: 'https://catalogo.test' };
const ASSINATURA = 'Loja de Teste · WhatsApp (49) 3555-2636 · loja@loja.test';

describe('e-mails dos clientes', () => {
  it('aprovação: para o e-mail do cliente, com o link para entrar e a assinatura da loja', () => {
    const email = emailDeAprovacao(CLIENTE, CONTEXTO);
    expect(email.para).toBe('compras@boavista.com.br');
    expect(email.assunto).toBe('Cadastro aprovado na Loja de Teste');
    expect(email.texto).toBe(
      [
        'Olá, Maria Souza.',
        'O cadastro da Boa Vista Agro no catálogo online da Loja de Teste foi aprovado.',
        'Entre com este e-mail para ver os preços e fazer pedidos com os dados da empresa já preenchidos. A cada entrada, você recebe um código de 6 números: não há senha.',
        'Entrar no catálogo: https://catalogo.test/entrar',
        ASSINATURA,
      ].join('\n\n') + '\n',
    );
    expect(email.html).toContain('href="https://catalogo.test/entrar"');
    expect(email.html).toContain('>Entrar no catálogo</a>');
    expect(email.html).toContain('<html lang="pt-BR">');
  });

  it('boas-vindas: diz que a loja fez o cadastro, com o mesmo link', () => {
    const email = emailDeBoasVindas(CLIENTE, CONTEXTO);
    expect(email.assunto).toBe('Sua conta no catálogo da Loja de Teste');
    expect(email.texto).toContain('A Loja de Teste cadastrou a Boa Vista Agro no catálogo online.');
    expect(email.texto).toContain('Entrar no catálogo: https://catalogo.test/entrar');
  });

  it('recusa: curta, com o WhatsApp da loja e sem link para entrar; sem nome fantasia, usa a razão social', () => {
    const email = emailDeRecusa({ ...CLIENTE, nomeFantasia: '' }, CONTEXTO);
    expect(email.assunto).toBe('Seu pedido de cadastro na Loja de Teste');
    expect(email.texto).toContain('Não foi possível aprovar o cadastro da Agropecuária Boa Vista Ltda no catálogo online da Loja de Teste.');
    expect(email.texto).toContain('Para conversar sobre isso, fale com a loja pelo WhatsApp (49) 3555-2636.');
    expect(email.texto).not.toContain('/entrar');
    expect(email.html).not.toContain('<a ');
  });

  it('o que o cliente digitou nunca vira HTML', () => {
    const email = emailDeAprovacao({ ...CLIENTE, nomeFantasia: '<script>alert(1)</script>', contato: 'Ana & "Bia"' }, CONTEXTO);
    expect(email.html).not.toContain('<script>');
    expect(email.html).toContain('&lt;script&gt;alert(1)&lt;/script&gt;');
    expect(email.html).toContain('Olá, Ana &amp; &quot;Bia&quot;.');
    expect(escaparHtml(`<a href='x'>&</a>`)).toBe('&lt;a href=&#39;x&#39;&gt;&amp;&lt;/a&gt;');
  });

  it('o WhatsApp da loja aparece formatado, fixo ou celular', () => {
    expect(formatarWhatsapp('554935552636')).toBe('(49) 3555-2636');
    expect(formatarWhatsapp('5549999998888')).toBe('(49) 99999-8888');
    expect(formatarWhatsapp('123')).toBe('123');
  });
});
````

- [ ] **Passo 2: rode e veja falhar**

```bash
npx vitest run src/lib/api/email.test.ts src/lib/api/emails-de-clientes.test.ts
```

Esperado: `Test Files  2 failed (2)`, com `Error: Cannot find module './email'` e `Error: Cannot find module './emails-de-clientes'`.

- [ ] **Passo 3: a loja nas dependências, o envio e os três e-mails**

````diff
diff --git a/src/lib/api/ambiente.ts b/src/lib/api/ambiente.ts
index 0c31ef8..ec2df09 100644
--- a/src/lib/api/ambiente.ts
+++ b/src/lib/api/ambiente.ts
@@ -1,3 +1,5 @@
+import config from '../../../content/config.json';
+
 /** Armazém chave-valor no formato do Workers KV (só o que a API usa). */
 export interface ArmazemChaveValor {
   get(chave: string): Promise<string | null>;
@@ -38,13 +40,19 @@ export type Ambiente = {
   LIMITES?: ArmazemChaveValor;
   /** O banco dos clientes (fase 8b), ligado só em Produção: nas prévias, a área do cliente responde que falta configurar. */
   DB?: BancoD1;
+  /** A chave da API do Resend, que manda os e-mails dos clientes. Sem ela, os e-mails não saem e o painel avisa. */
+  RESEND_API_KEY?: string;
 };
 
+/** O que a API sabe da loja (Configurações do painel): o nome e os contatos que os e-mails dos clientes mostram. */
+export type LojaDaApi = { nome: string; email: string; whatsapp: string };
+
 export type FetchApi = (entrada: string, init?: RequestInit & { duplex?: 'half' }) => Promise<Response>;
 
 /** Tudo o que os tratadores da API pedem de fora, para os testes trocarem relógio, espera e rede. */
 export type Dependencias = {
   env: Ambiente;
+  loja: LojaDaApi;
   fetch: FetchApi;
   /** Milissegundos desde 1970. */
   agora: () => number;
@@ -57,6 +65,8 @@ export type ContextoPages = { request: Request; env: Ambiente };
 export function dependenciasPadrao(env: Ambiente): Dependencias {
   return {
     env,
+    // O deploy empacota o `content/config.json` junto com as Functions: uma mudança em Configurações chega aqui no deploy seguinte.
+    loja: { nome: config.loja.nome, email: config.loja.email, whatsapp: config.loja.whatsapp },
     // Uma seta, e não `fetch` solto: nos Workers, chamar `deps.fetch(...)` com `this` trocado dá "Illegal invocation".
     fetch: (entrada, init) => fetch(entrada, init),
     agora: () => Date.now(),
````

````diff
diff --git a/src/lib/api/teste-api.ts b/src/lib/api/teste-api.ts
index 5018864..c7d9fdd 100644
--- a/src/lib/api/teste-api.ts
+++ b/src/lib/api/teste-api.ts
@@ -1,5 +1,5 @@
 import { conteudoExemplo } from '../conteudo/exemplo';
-import type { Ambiente, Dependencias } from './ambiente';
+import type { Ambiente, Dependencias, LojaDaApi } from './ambiente';
 import { ITERACOES_MINIMAS, gerarHashSenha } from './senha';
 import { cookieDeSessao } from './sessao';
 import { arquivosDeConteudo, criarGithubFalso, type ArquivosIniciais, type GithubFalso } from './teste-github';
@@ -12,6 +12,7 @@ export const SEGREDO_DE_TESTE = 'segredo-de-sessao-so-para-testes-0123456789';
 export const TOKEN_DE_TESTE = 'token-falso-so-para-testes';
 export const REPO_DE_TESTE = 'loja/catalogo';
 export const INSTANTE_INICIAL = Date.UTC(2026, 9, 2, 15, 0, 0);
+export const LOJA_DE_TESTE: LojaDaApi = { nome: 'Loja de Teste', email: 'loja@loja.test', whatsapp: '554935552636' };
 
 export type AmbienteDeTeste = {
   deps: Dependencias;
@@ -42,6 +43,7 @@ export async function criarAmbienteDeTeste(
   };
   const deps: Dependencias = {
     env,
+    loja: LOJA_DE_TESTE,
     fetch: rede,
     agora: () => agora,
     esperar: async (ms) => {
````

````diff
diff --git a/scripts/painel/servidor.ts b/scripts/painel/servidor.ts
index 6bbacf2..76845db 100644
--- a/scripts/painel/servidor.ts
+++ b/scripts/painel/servidor.ts
@@ -40,8 +40,10 @@ export async function iniciarServidorDoPainel(opcoes: OpcoesDoServidor): Promise
     GITHUB_API_URL: 'https://github.invalid',
     LIMITES: criarKvFalso(),
   };
+  const config = JSON.parse(String(opcoes.arquivos['content/config.json'])) as { loja: Dependencias['loja'] };
   const deps: Dependencias = {
     env,
+    loja: { nome: config.loja.nome, email: config.loja.email, whatsapp: config.loja.whatsapp },
     fetch: (url, init) => github.fetch(url, init),
     agora: () => Date.now(),
     esperar: (ms) => new Promise((resolver) => setTimeout(resolver, ms)),
````

````diff
diff --git a/src/lib/pedido/whatsapp.ts b/src/lib/pedido/whatsapp.ts
index 3634c85..4d4d590 100644
--- a/src/lib/pedido/whatsapp.ts
+++ b/src/lib/pedido/whatsapp.ts
@@ -11,3 +11,9 @@ export function linkWhatsApp(numero: string, mensagem?: string): string {
 export function cabeNoLink(mensagem: string, limite = LIMITE_MENSAGEM_WHATSAPP): boolean {
   return mensagem.length <= limite;
 }
+
+/** "554935552636" → "(49) 3555-2636"; "5549999998888" → "(49) 99999-8888". Outro formato volta como está. */
+export function formatarWhatsapp(numero: string): string {
+  const m = /^55(\d{2})(\d{4,5})(\d{4})$/.exec(numero);
+  return m ? `(${m[1]}) ${m[2]}-${m[3]}` : numero;
+}
````

`src/lib/api/email.ts`:

````ts
import type { Ambiente, Dependencias } from './ambiente';

export const URL_DO_RESEND = 'https://api.resend.com/emails';
/** O endereço de envio, no domínio verificado no Resend (spec da fase 8, §7.1). As respostas vão para o e-mail da loja. */
export const ENDERECO_DE_ENVIO = 'catalogo@pacce.com.br';
const ESPERA_MAXIMA_MS = 10_000;

export type Email = { para: string; assunto: string; texto: string; html: string };
/** Um e-mail que não saiu nunca desfaz a ação: a tela avisa para falar com o cliente pelo WhatsApp (spec §7.5). */
export type ResultadoDoEnvio = 'enviado' | 'falhou';

/** Os e-mails só saem com a chave do Resend cadastrada na Cloudflare. */
export function emailLigado(env: Ambiente): boolean {
  return Boolean(env.RESEND_API_KEY);
}

/** Manda pelo Resend. Nunca lança: sem chave, sem rede ou com recusa, devolve "falhou" e anota só o motivo, nada do cliente. */
export async function enviarEmail(deps: Dependencias, email: Email): Promise<ResultadoDoEnvio> {
  const chave = deps.env.RESEND_API_KEY;
  if (!chave) {
    console.error('E-mail não enviado: falta RESEND_API_KEY.');
    return 'falhou';
  }
  try {
    const resposta = await deps.fetch(URL_DO_RESEND, {
      method: 'POST',
      headers: { authorization: `Bearer ${chave}`, 'content-type': 'application/json' },
      body: JSON.stringify({
        from: `${deps.loja.nome.replace(/[<>"\\]/g, '')} <${ENDERECO_DE_ENVIO}>`,
        to: [email.para],
        reply_to: deps.loja.email,
        subject: email.assunto,
        text: email.texto,
        html: email.html,
      }),
      signal: AbortSignal.timeout(ESPERA_MAXIMA_MS),
    });
    if (resposta.ok) return 'enviado';
    console.error(`E-mail não enviado: o Resend respondeu ${resposta.status}.`);
  } catch (e) {
    console.error(`E-mail não enviado: ${e instanceof Error ? e.name : typeof e}.`);
  }
  return 'falhou';
}
````

`src/lib/api/teste-email.ts`:

````ts
import { URL_DO_RESEND } from './email';

/** Um e-mail como chegou ao Resend de mentira (o corpo JSON da API dele). */
export type EmailNoResend = { from: string; to: string[]; reply_to: string; subject: string; text: string; html: string };

export type ResendFalso = {
  /** Faz o papel do `fetch` para a API do Resend. */
  fetch: (entrada: string, init?: RequestInit) => Promise<Response>;
  /** A caixa de saída: os e-mails aceitos, na ordem. */
  enviados(): EmailNoResend[];
  /** As próximas `n` chamadas respondem 429, como o Resend no limite do dia. */
  recusarAsProximas(n: number): void;
};

/** O Resend de mentira (testes e painel local): confere a chave e guarda os e-mails numa caixa de saída em memória. */
export function criarResendFalso(chave: string): ResendFalso {
  const enviados: EmailNoResend[] = [];
  let recusar = 0;
  return {
    async fetch(entrada, init) {
      if (entrada !== URL_DO_RESEND || init?.method !== 'POST') throw new Error(`Resend de mentira: chamada inesperada ${init?.method} ${entrada}`);
      if (new Headers(init.headers).get('authorization') !== `Bearer ${chave}`) return Response.json({ name: 'validation_error' }, { status: 401 });
      if (recusar > 0) {
        recusar -= 1;
        return Response.json({ name: 'daily_quota_exceeded' }, { status: 429 });
      }
      enviados.push(JSON.parse(String(init.body)) as EmailNoResend);
      return Response.json({ id: `email-${enviados.length}` });
    },
    enviados: () => [...enviados],
    recusarAsProximas: (n) => {
      recusar = n;
    },
  };
}
````

`src/lib/api/emails-de-clientes.ts`:

````ts
import { nomeDeExibicao, type DadosDoCliente } from '../clientes/dados';
import { formatarWhatsapp } from '../pedido/whatsapp';
import type { LojaDaApi } from './ambiente';
import type { Email } from './email';

/** O que todo e-mail precisa saber: a loja (assinatura) e o endereço do site, de onde saem os links. */
export type ContextoDoEmail = { loja: LojaDaApi; origem: string };

type Corpo = { assunto: string; paragrafos: string[]; botao?: { texto: string; caminho: string } };

/** As cores da marca (as mesmas de `globals.css`), escritas no HTML: os programas de e-mail não leem folha de estilo. */
const COR = { marinho: '#133163', amarelo: '#ffec17', papel: '#f4f1ea', tinta: '#15171c', cinza: '#5a5f6a' };

export function escaparHtml(texto: string): string {
  return texto.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c] ?? c);
}

/**
 * Um e-mail em texto simples e numa versão HTML curta (spec da fase 8, §7.6): a faixa marinho com o nome da loja em amarelo
 * (sem imagem, que os programas de e-mail costumam bloquear), os parágrafos, o botão e a assinatura com os contatos.
 */
function montar(cliente: DadosDoCliente, corpo: Corpo, { loja, origem }: ContextoDoEmail): Email {
  const saudacao = `Olá, ${cliente.contato.trim()}.`;
  const assinatura = `${loja.nome} · WhatsApp ${formatarWhatsapp(loja.whatsapp)} · ${loja.email}`;
  const link = corpo.botao ? `${origem}${corpo.botao.caminho}` : null;
  const texto = [saudacao, ...corpo.paragrafos, ...(corpo.botao && link ? [`${corpo.botao.texto}: ${link}`] : []), assinatura].join('\n\n') + '\n';
  const p = (t: string) => `<p style="margin:0 0 16px">${escaparHtml(t)}</p>`;
  const botao =
    corpo.botao && link
      ? `<p style="margin:24px 0 8px"><a href="${escaparHtml(link)}" style="display:inline-block;background:${COR.amarelo};color:${COR.marinho};border:2px solid ${COR.marinho};padding:12px 20px;font-weight:bold;text-decoration:none;text-transform:uppercase">${escaparHtml(corpo.botao.texto)}</a></p>`
      : '';
  const html = [
    `<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><title>${escaparHtml(corpo.assunto)}</title></head>`,
    `<body style="margin:0;background:${COR.papel};font-family:Arial,Helvetica,sans-serif;color:${COR.tinta}">`,
    `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${COR.papel}"><tr><td align="center" style="padding:24px 12px">`,
    `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#ffffff">`,
    `<tr><td style="background:${COR.marinho};color:${COR.amarelo};padding:16px 24px;font-size:20px;font-weight:bold;letter-spacing:1px;text-transform:uppercase">${escaparHtml(loja.nome)}</td></tr>`,
    `<tr><td style="padding:24px;font-size:16px;line-height:1.5">${p(saudacao)}${corpo.paragrafos.map(p).join('')}${botao}</td></tr>`,
    `<tr><td style="padding:16px 24px;border-top:2px solid ${COR.marinho};font-size:13px;color:${COR.cinza}">${escaparHtml(assinatura)}</td></tr>`,
    `</table></td></tr></table></body></html>`,
  ].join('');
  return { para: cliente.email, assunto: corpo.assunto, texto, html };
}

const COMO_ENTRAR = 'Entre com este e-mail para ver os preços e fazer pedidos com os dados da empresa já preenchidos. A cada entrada, você recebe um código de 6 números: não há senha.';
const ENTRAR = { texto: 'Entrar no catálogo', caminho: '/entrar' };

/** A loja aprovou o pedido de cadastro. */
export function emailDeAprovacao(cliente: DadosDoCliente, contexto: ContextoDoEmail): Email {
  const { loja } = contexto;
  return montar(
    cliente,
    { assunto: `Cadastro aprovado na ${loja.nome}`, paragrafos: [`O cadastro da ${nomeDeExibicao(cliente)} no catálogo online da ${loja.nome} foi aprovado.`, COMO_ENTRAR], botao: ENTRAR },
    contexto,
  );
}

/** A loja cadastrou o cliente direto pelo painel. */
export function emailDeBoasVindas(cliente: DadosDoCliente, contexto: ContextoDoEmail): Email {
  const { loja } = contexto;
  return montar(
    cliente,
    { assunto: `Sua conta no catálogo da ${loja.nome}`, paragrafos: [`A ${loja.nome} cadastrou a ${nomeDeExibicao(cliente)} no catálogo online.`, COMO_ENTRAR], botao: ENTRAR },
    contexto,
  );
}

/** A loja recusou o pedido de cadastro: um e-mail curto, com o WhatsApp para conversar. */
export function emailDeRecusa(cliente: DadosDoCliente, contexto: ContextoDoEmail): Email {
  const { loja } = contexto;
  return montar(
    cliente,
    {
      assunto: `Seu pedido de cadastro na ${loja.nome}`,
      paragrafos: [
        `Não foi possível aprovar o cadastro da ${nomeDeExibicao(cliente)} no catálogo online da ${loja.nome}.`,
        `Para conversar sobre isso, fale com a loja pelo WhatsApp ${formatarWhatsapp(loja.whatsapp)}.`,
      ],
    },
    contexto,
  );
}
````

- [ ] **Passo 4: rode e veja passar**

```bash
npx vitest run src/lib/api/email.test.ts src/lib/api/emails-de-clientes.test.ts src/lib/api/independencia.test.ts
npx tsc --noEmit
```

Esperado: `Test Files  3 passed (3)` e `Tests  18 passed (18)`; `tsc` sem saída. A guarda de independência continua verde: o `import` do JSON não é pacote de fora.

- [ ] **Passo 5: commit**

```bash
git add src/lib/api scripts/painel/servidor.ts src/lib/pedido/whatsapp.ts
git commit -m "feat: e-mails de aprovação, boas-vindas e recusa pelo Resend, com o contato da loja lido de Configurações no deploy"
```

---

### Task 4: os clientes no banco

O SQL dos clientes, num arquivo só. Cada função tem uma regra:
- **`inserirCliente`:** normaliza os dados e recusa o e-mail já usado com 409, dizendo de quem é.
- **`alterarCliente`:**
  - troca os dados e, de quem não está pendente, a categoria;
  - um e-mail novo volta a ser "não confirmado";
  - no `UPDATE`, o SQLite compara com o valor antigo.
- **`mudarSituacao`:** só muda se a situação ainda for a esperada (`WHERE situacao = ?`), e devolve `null` se nada mudou.
- **`apagarCliente`:** com a situação, só apaga quem ainda está nela, que é o que "Recusar" usa.

As categorias saem de `src/lib/precos/esquema.ts` para `src/lib/precos/categorias.ts`, sem zod. O `esquema.ts` só reexporta, então os imports de hoje continuam valendo.

**Arquivos:**
- Modificar: `src/lib/api/tipos.ts`, `src/lib/precos/esquema.ts`
- Criar: `src/lib/precos/categorias.ts`, `src/lib/api/clientes-no-banco.ts`
- Testes: `src/lib/api/clientes-no-banco.test.ts`

**Interfaces:**
- Consome: `prepararBanco` e `criarD1Falso` (Task 1); `normalizarDadosDoCliente`, `CLIENTE_VALIDO` e `outroCliente` (Task 2).
- Produz:
  - em `categorias.ts`: `CATEGORIAS_DE_PRECO`, `CategoriaDePreco` e `NOME_DA_CATEGORIA`;
  - em `tipos.ts`:
    - os códigos de erro `cliente-inexistente`, `email-repetido` e `situacao-mudou`;
    - `SituacaoDoCliente` e `ClienteDoPainel` (`{ id, situacao, categoria, dados, emailConfirmado, criadoEm }`);
    - `ListaDeClientes` (`{ clientes, emailLigado }`);
    - `PedidoSalvarCliente`, `PedidoAprovarCliente`, `PedidoBloquearCliente`, `PedidoDeCliente` e `RespostaDeCliente` (`{ cliente, email? }`);
  - em `clientes-no-banco.ts`: `listarClientes`, `obterCliente`, `inserirCliente(db, NovoCliente)`, `alterarCliente(db, id, dados, categoria, agora)`, `mudarSituacao(db, id, de, para, categoria, agora)` e `apagarCliente(db, id, situacao?)`.

- [ ] **Passo 1: escreva o teste**

`src/lib/api/clientes-no-banco.test.ts`:

````ts
import { describe, expect, it } from 'vitest';
import { CLIENTE_VALIDO, outroCliente } from '../clientes/teste-clientes';
import { prepararBanco } from './banco';
import { alterarCliente, apagarCliente, inserirCliente, listarClientes, mudarSituacao, obterCliente, type NovoCliente } from './clientes-no-banco';
import { ErroApi } from './respostas';
import { criarD1Falso } from './teste-d1';

const AGORA = Date.UTC(2026, 9, 24, 15, 0, 0);

async function banco() {
  const db = criarD1Falso();
  await prepararBanco(db);
  return db;
}

const ativo = (mudanca: Partial<NovoCliente> = {}): NovoCliente => ({ dados: CLIENTE_VALIDO, situacao: 'ativo', categoria: 'lojista', emailConfirmado: false, agora: AGORA, ...mudanca });

async function erroDe(promessa: Promise<unknown>): Promise<ErroApi> {
  try {
    await promessa;
  } catch (e) {
    if (e instanceof ErroApi) return e;
    throw e;
  }
  throw new Error('não lançou');
}

describe('clientes no banco', () => {
  it('grava os dados normalizados e devolve o cliente como o painel recebe', async () => {
    const db = await banco();
    const cliente = await inserirCliente(db, ativo());
    expect(cliente).toEqual({
      id: 1,
      situacao: 'ativo',
      categoria: 'lojista',
      dados: { ...CLIENTE_VALIDO, email: 'compras@boavista.com.br', cnpj: '11222333000181', cep: '89665000' },
      emailConfirmado: false,
      criadoEm: '2026-10-24T15:00:00.000Z',
    });
    expect(await obterCliente(db, 1)).toEqual(cliente);
    expect(await obterCliente(db, 2)).toBeNull();
  });

  it('lista na ordem de chegada; um pendente chega sem categoria', async () => {
    const db = await banco();
    await inserirCliente(db, ativo());
    await inserirCliente(db, ativo({ dados: outroCliente(), situacao: 'pendente', categoria: null, emailConfirmado: true }));
    const lista = await listarClientes(db);
    expect(lista.map((c) => [c.id, c.situacao, c.categoria, c.emailConfirmado])).toEqual([
      [1, 'ativo', 'lojista', false],
      [2, 'pendente', null, true],
    ]);
  });

  it('e-mail já usado (em qualquer caixa e com espaços) dá 409 com o nome do outro cliente', async () => {
    const db = await banco();
    await inserirCliente(db, ativo());
    const erro = await erroDe(inserirCliente(db, ativo({ dados: outroCliente({ email: ' COMPRAS@boavista.com.br' }) })));
    expect([erro.status, erro.codigo, erro.message]).toEqual([409, 'email-repetido', 'Já existe um cliente com este e-mail: Agropecuária Boa Vista Ltda.']);
  });

  it('alterar troca os dados e a categoria; e-mail novo volta a não confirmado; e-mail de outro dá 409', async () => {
    const db = await banco();
    await inserirCliente(db, ativo({ emailConfirmado: true }));
    await inserirCliente(db, ativo({ dados: outroCliente() }));
    const mesmoEmail = await alterarCliente(db, 1, { ...CLIENTE_VALIDO, cidade: 'Joaçaba' }, 'atacado', AGORA + 1);
    expect([mesmoEmail?.dados.cidade, mesmoEmail?.categoria, mesmoEmail?.emailConfirmado]).toEqual(['Joaçaba', 'atacado', true]);
    const outroEmail = await alterarCliente(db, 1, { ...CLIENTE_VALIDO, email: 'novo@boavista.com.br' }, 'atacado', AGORA + 2);
    expect([outroEmail?.dados.email, outroEmail?.emailConfirmado]).toEqual(['novo@boavista.com.br', false]);
    const erro = await erroDe(alterarCliente(db, 1, outroCliente(), 'atacado', AGORA + 3));
    expect([erro.status, erro.message]).toEqual([409, 'Já existe um cliente com este e-mail: Pet Shop Exemplo Ltda.']);
    expect(await alterarCliente(db, 99, CLIENTE_VALIDO, 'lojista', AGORA)).toBeNull();
  });

  it('alterar um pendente corrige os dados e continua sem categoria', async () => {
    const db = await banco();
    await inserirCliente(db, ativo({ situacao: 'pendente', categoria: null }));
    const alterado = await alterarCliente(db, 1, { ...CLIENTE_VALIDO, numero: '300' }, 'atacado', AGORA);
    expect([alterado?.situacao, alterado?.categoria, alterado?.dados.numero]).toEqual(['pendente', null, '300']);
  });

  it('muda a situação só a partir da situação esperada, com a categoria junto quando vem', async () => {
    const db = await banco();
    await inserirCliente(db, ativo({ situacao: 'pendente', categoria: null }));
    expect(await mudarSituacao(db, 1, 'ativo', 'bloqueado', null, AGORA)).toBeNull();
    const aprovado = await mudarSituacao(db, 1, 'pendente', 'ativo', 'atacado', AGORA);
    expect([aprovado?.situacao, aprovado?.categoria]).toEqual(['ativo', 'atacado']);
    const bloqueado = await mudarSituacao(db, 1, 'ativo', 'bloqueado', null, AGORA);
    expect([bloqueado?.situacao, bloqueado?.categoria]).toEqual(['bloqueado', 'atacado']);
    expect(await mudarSituacao(db, 1, 'pendente', 'ativo', 'lojista', AGORA)).toBeNull();
  });

  it('apagar tira o cliente na hora e diz se ele existia; com a situação, só apaga quem ainda está nela', async () => {
    const db = await banco();
    await inserirCliente(db, ativo());
    expect(await apagarCliente(db, 1, 'pendente')).toBe(false);
    expect(await apagarCliente(db, 1)).toBe(true);
    expect(await apagarCliente(db, 1)).toBe(false);
    await inserirCliente(db, ativo({ situacao: 'pendente', categoria: null }));
    expect(await apagarCliente(db, 2, 'pendente')).toBe(true);
    expect(await listarClientes(db)).toEqual([]);
  });
});
````

- [ ] **Passo 2: rode e veja falhar**

```bash
npx vitest run src/lib/api/clientes-no-banco.test.ts
```

Esperado: `Test Files  1 failed (1)`, com `Error: Cannot find module './clientes-no-banco'`.

- [ ] **Passo 3: as categorias sem zod, os contratos e o SQL**

`src/lib/precos/categorias.ts`:

````ts
/** As duas categorias de preço, fixas (spec da fase 8, §6.1). Sem zod: a API dos clientes também usa este arquivo. */
export const CATEGORIAS_DE_PRECO = ['lojista', 'atacado'] as const;
export type CategoriaDePreco = (typeof CATEGORIAS_DE_PRECO)[number];

/** Os nomes só aparecem no painel: o cliente nunca fica sabendo que existem categorias. */
export const NOME_DA_CATEGORIA: Record<CategoriaDePreco, string> = { lojista: 'Lojista', atacado: 'Atacado' };
````

````diff
diff --git a/src/lib/precos/esquema.ts b/src/lib/precos/esquema.ts
index ce1d684..58ba2d6 100644
--- a/src/lib/precos/esquema.ts
+++ b/src/lib/precos/esquema.ts
@@ -5,11 +5,7 @@ import { esquemaId } from '../conteudo/esquemas';
  * Os preços por categoria de cliente (spec da fase 8, §6.1). Ficam em `content/precos.json`, separados dos produtos de
  * propósito: o build do site nunca lê este arquivo, então nenhuma página, índice ou PDF tem como levar preço.
  */
-export const CATEGORIAS_DE_PRECO = ['lojista', 'atacado'] as const;
-export type CategoriaDePreco = (typeof CATEGORIAS_DE_PRECO)[number];
-
-/** Os nomes só aparecem no painel: o cliente nunca fica sabendo que existem categorias. */
-export const NOME_DA_CATEGORIA: Record<CategoriaDePreco, string> = { lojista: 'Lojista', atacado: 'Atacado' };
+export { CATEGORIAS_DE_PRECO, NOME_DA_CATEGORIA, type CategoriaDePreco } from './categorias';
 
 /** A chave do preço único de um produto sem eixo principal, ou com eixo principal de cor (a cor nunca muda o preço). */
 export const ITEM_UNICO = '_';
````

````diff
diff --git a/src/lib/api/tipos.ts b/src/lib/api/tipos.ts
index 63a790f..17648b3 100644
--- a/src/lib/api/tipos.ts
+++ b/src/lib/api/tipos.ts
@@ -1,5 +1,9 @@
 /** Contratos da API do painel (spec §10), compartilhados entre as Pages Functions e o painel. */
 
+import type { DadosDoCliente } from '../clientes/dados';
+import type { CategoriaDePreco } from '../precos/categorias';
+import type { ResultadoDoEnvio } from './email';
+
 export type CodigoErro =
   | 'configuracao'
   | 'origem-invalida'
@@ -23,6 +27,9 @@ export type CodigoErro =
   | 'github-resposta'
   | 'repositorio-ocupado'
   | 'conteudo-invalido'
+  | 'cliente-inexistente'
+  | 'email-repetido'
+  | 'situacao-mudou'
   | 'interno';
 
 /** Corpo de toda resposta de erro. `conflitos` só vem no 409 de `/api/publicar`. */
@@ -74,3 +81,34 @@ export type ItemHistorico = {
   mensagem: string;
   origem: 'painel' | 'outra';
 };
+
+/** Pendente: pediu cadastro e espera a loja. Ativo: entra e vê preços. Bloqueado: não entra (spec da fase 8, §7.5). */
+export type SituacaoDoCliente = 'pendente' | 'ativo' | 'bloqueado';
+
+/** Um cliente como o painel recebe. Os dados vêm como guardados: e-mail em minúsculas, CNPJ e CEP sem pontuação. */
+export type ClienteDoPainel = {
+  id: number;
+  situacao: SituacaoDoCliente;
+  /** `null` só enquanto o cadastro está pendente. */
+  categoria: CategoriaDePreco | null;
+  dados: DadosDoCliente;
+  /** O cliente já usou um código mandado para este e-mail (quem a loja cadastrou começa sem). */
+  emailConfirmado: boolean;
+  /** ISO 8601. */
+  criadoEm: string;
+};
+
+/** `GET /api/clientes/lista`. `emailLigado` é falso enquanto a chave do Resend não foi cadastrada na Cloudflare. */
+export type ListaDeClientes = { clientes: ClienteDoPainel[]; emailLigado: boolean };
+
+/**
+ * `POST /api/clientes/salvar`: sem `id` cadastra (ativo, com boas-vindas); com `id`, altera os dados e a categoria. A
+ * categoria é obrigatória, menos ao corrigir os dados de um pedido pendente (ela só vem na aprovação).
+ */
+export type PedidoSalvarCliente = { id?: number; dados: DadosDoCliente; categoria: CategoriaDePreco | null };
+export type PedidoAprovarCliente = { id: number; categoria: CategoriaDePreco };
+export type PedidoBloquearCliente = { id: number; bloqueado: boolean };
+export type PedidoDeCliente = { id: number };
+
+/** A resposta das ações que mudam um cliente. `email` vem quando a ação manda um e-mail (cadastrar, aprovar e recusar). */
+export type RespostaDeCliente = { cliente: ClienteDoPainel | null; email?: ResultadoDoEnvio };
````

`src/lib/api/clientes-no-banco.ts`:

````ts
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
};

const COLUNAS =
  'id, situacao, categoria, email, razao_social, nome_fantasia, cnpj, contato, cep, rua, numero, complemento, bairro, cidade, uf, email_confirmado_em, criado_em';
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
 * no primeiro código). `null` se o cliente não existe mais.
 */
export async function alterarCliente(db: BancoD1, id: number, dadosNovos: DadosDoCliente, categoria: CategoriaDePreco | null, agora: number): Promise<ClienteDoPainel | null> {
  const dados = normalizarDadosDoCliente(dadosNovos);
  await conferirEmailLivre(db, dados.email, id);
  const atribuicoes = COLUNAS_DOS_DADOS.map((coluna) => `${coluna} = ?`).join(', ');
  const r = await db
    .prepare(
      `UPDATE clientes SET ${atribuicoes},
         categoria = CASE WHEN situacao = 'pendente' THEN NULL ELSE coalesce(?, categoria) END,
         email_confirmado_em = CASE WHEN email = ? THEN email_confirmado_em ELSE NULL END,
         alterado_em = ?
       WHERE id = ?`,
    )
    .bind(...valoresDosDados(dados), categoria, dados.email, agora, id)
    .run()
    .catch(traduzirUnicidade);
  return r.meta.changes > 0 ? obterCliente(db, id) : null;
}

/**
 * Muda a situação só se ela ainda for `de` (aprovar só um pendente, bloquear só um ativo...); a categoria, quando vem,
 * entra junto. `null` quando nada mudou: o cliente sumiu ou já mudou de situação em outra aba.
 */
export async function mudarSituacao(
  db: BancoD1,
  id: number,
  de: SituacaoDoCliente,
  para: SituacaoDoCliente,
  categoria: CategoriaDePreco | null,
  agora: number,
): Promise<ClienteDoPainel | null> {
  const r = await db
    .prepare('UPDATE clientes SET situacao = ?, categoria = coalesce(?, categoria), alterado_em = ? WHERE id = ? AND situacao = ?')
    .bind(para, categoria, agora, id, de)
    .run();
  return r.meta.changes > 0 ? obterCliente(db, id) : null;
}

/**
 * Apaga o cliente na hora (spec da fase 8, §7.9); com `situacao`, só se ele ainda estiver nela (recusar só apaga um pedido
 * que continua pendente). `false` quando nada foi apagado.
 */
export async function apagarCliente(db: BancoD1, id: number, situacao: SituacaoDoCliente | null = null): Promise<boolean> {
  const r = await db.prepare('DELETE FROM clientes WHERE id = ?1 AND (?2 IS NULL OR situacao = ?2)').bind(id, situacao).run();
  return r.meta.changes > 0;
}
````

- [ ] **Passo 4: rode e veja passar**

```bash
npx vitest run src/lib/api/clientes-no-banco.test.ts src/lib/precos
npx tsc --noEmit
```

Esperado: `Test Files  15 passed (15)` e `Tests  165 passed (165)`; `tsc` sem saída.

- [ ] **Passo 5: commit**

```bash
git add src/lib/api src/lib/precos
git commit -m "feat: os clientes no banco (gravar, listar, alterar, mudar a situação e apagar), com o e-mail único"
```

---

### Task 5: a API da tela Clientes

**Rotas.** Seis rotas, uma Function cada em `functions/api/clientes/`. O roteador passa a aceitar `/api/<pasta>/<nome>`:

| Rota | O que faz |
|---|---|
| `GET /api/clientes/lista` | `{ clientes, emailLigado }` |
| `POST /api/clientes/salvar` | `{ dados, categoria }` cadastra; com `id`, altera |
| `POST /api/clientes/aprovar` | `{ id, categoria }` |
| `POST /api/clientes/recusar` | `{ id }` |
| `POST /api/clientes/bloquear` | `{ id, bloqueado }` |
| `POST /api/clientes/excluir` | `{ id }` → 204 |

**Ordem em cada rota:**
1. a sessão do painel (e, nos POST, o Origin e o JSON);
2. o corpo até 8 KB;
3. a validação dos dados;
4. o banco: sem `DB`, 500 "Falta configurar na Cloudflare: DB.";
5. a ação;
6. o e-mail.

**Respostas de erro:**
- 404 "Este cliente não existe mais. Atualize a lista.";
- 409 "Este cliente mudou em outra tela. Atualize a lista.";
- 409 "Já existe um cliente com este e-mail: <razão social>.";
- 400 com o campo errado, por exemplo "CNPJ: CNPJ inválido. Confira os números e as letras.".

**Painel local:**
- ganha o D1 e o Resend de mentira;
- `/__teste/emails` lê a caixa de saída;
- `/__teste/cliente-pendente` grava um pedido de cadastro como o do site (a 8b2 faz a tela).

O ambiente de teste (`criarAmbienteComGithub`) também ganha o banco e o Resend de mentira.

**Arquivos:**
- Modificar: `src/lib/api/roteador.ts`, `src/lib/api/teste-api.ts`, `scripts/painel/servidor.ts`
- Criar: `src/lib/api/clientes.ts` e `functions/api/clientes/{lista,salvar,aprovar,recusar,bloquear,excluir}.ts`
- Testes: `src/lib/api/clientes.test.ts`; modificar `src/lib/api/roteador.test.ts`, `src/lib/api/independencia.test.ts` e `scripts/painel/servidor.test.ts`

**Interfaces:**
- Consome: Tasks 1 a 4.
- Produz:
  - `manipularListaDeClientes`, `manipularSalvarCliente`, `manipularAprovarCliente`, `manipularRecusarCliente`, `manipularBloquearCliente` e `manipularExcluirCliente`;
  - as chaves `'clientes/lista'` … `'clientes/excluir'` em `ROTAS`;
  - `CHAVE_DO_RESEND_DE_TESTE`;
  - `criarAmbienteComGithub(...)`, que agora devolve também `banco: D1Falso` e `resend: ResendFalso`;
  - `ServidorDoPainel.resend`.

- [ ] **Passo 1: escreva os testes**

`src/lib/api/clientes.test.ts`:

````ts
import { afterEach, describe, expect, it, vi } from 'vitest';
import { CLIENTE_VALIDO, outroCliente } from '../clientes/teste-clientes';
import { prepararBanco } from './banco';
import { inserirCliente } from './clientes-no-banco';
import { tratarApi } from './roteador';
import { criarAmbienteComGithub, pedido } from './teste-api';
import type { Ambiente } from './ambiente';
import type { ClienteDoPainel } from './tipos';

async function ambiente(extras: Partial<Ambiente> = {}) {
  const amb = await criarAmbienteComGithub(undefined, extras);
  const cookie = await amb.cookieAberto();
  const chamar = async (caminho: string, corpo?: unknown, opcoes: Parameters<typeof pedido>[1] = {}) => {
    const r = await tratarApi(pedido(`/api/clientes/${caminho}`, { metodo: corpo === undefined ? 'GET' : 'POST', corpo, cookie, ...opcoes }), amb.deps);
    return { status: r.status, cache: r.headers.get('cache-control'), corpo: r.status === 204 ? null : await r.json() };
  };
  /** Um pedido de cadastro que chegou pelo site (a fase 8b2 faz a tela; aqui ele vai direto para o banco). */
  const pendente = async (dados = outroCliente()) => {
    await prepararBanco(amb.banco);
    return inserirCliente(amb.banco, { dados, situacao: 'pendente', categoria: null, emailConfirmado: true, agora: amb.deps.agora() });
  };
  return { ...amb, chamar, pendente };
}

describe('API da tela Clientes', () => {
  afterEach(() => vi.restoreAllMocks());

  it('sem sessão do painel, toda rota dá 401 e não toca o banco', async () => {
    const { deps, banco } = await ambiente();
    for (const [caminho, corpo] of [['lista', undefined], ['salvar', { dados: CLIENTE_VALIDO, categoria: 'lojista' }], ['excluir', { id: 1 }]] as const) {
      const r = await tratarApi(pedido(`/api/clientes/${caminho}`, { metodo: corpo ? 'POST' : 'GET', corpo }), deps);
      expect([caminho, r.status]).toEqual([caminho, 401]);
    }
    expect(banco.consultas()).toBe(0);
  });

  it('sem o banco ligado (prévia, ou antes de criar o D1), diz o que falta configurar', async () => {
    const { chamar } = await ambiente({ DB: undefined });
    expect(await chamar('lista')).toMatchObject({ status: 500, corpo: { erro: 'configuracao', mensagem: 'Falta configurar na Cloudflare: DB.' } });
  });

  it('a lista começa vazia, sem cache, e diz se os e-mails estão ligados', async () => {
    expect(await (await ambiente()).chamar('lista')).toEqual({ status: 200, cache: 'no-store', corpo: { clientes: [], emailLigado: true } });
    expect((await (await ambiente({ RESEND_API_KEY: undefined })).chamar('lista')).corpo.emailLigado).toBe(false);
  });

  it('cadastrar pelo painel cria o cliente ativo e manda as boas-vindas para o e-mail dele', async () => {
    const { chamar, resend } = await ambiente();
    const r = await chamar('salvar', { dados: CLIENTE_VALIDO, categoria: 'atacado' });
    expect(r.status).toBe(200);
    expect(r.corpo.email).toBe('enviado');
    expect(r.corpo.cliente).toMatchObject({ id: 1, situacao: 'ativo', categoria: 'atacado', emailConfirmado: false, dados: { email: 'compras@boavista.com.br', cnpj: '11222333000181' } });
    expect(resend.enviados().map((e) => [e.to, e.subject])).toEqual([[['compras@boavista.com.br'], 'Sua conta no catálogo da Loja de Teste']]);
    expect(resend.enviados()[0].text).toContain('https://catalogo.test/entrar');
    expect((await chamar('lista')).corpo.clientes).toEqual([r.corpo.cliente]);
  });

  it('se o e-mail não sai, o cadastro continua valendo e a resposta diz "falhou"', async () => {
    const { chamar, resend } = await ambiente();
    vi.spyOn(console, 'error').mockImplementation(() => {});
    resend.recusarAsProximas(1);
    const r = await chamar('salvar', { dados: CLIENTE_VALIDO, categoria: 'lojista' });
    expect([r.status, r.corpo.email, r.corpo.cliente.situacao]).toEqual([200, 'falhou', 'ativo']);
    expect((await chamar('lista')).corpo.clientes).toHaveLength(1);
  });

  it('recusa dados inválidos, categoria desconhecida e e-mail repetido, sem gravar', async () => {
    const { chamar, resend } = await ambiente();
    expect(await chamar('salvar', { dados: { ...CLIENTE_VALIDO, cnpj: '123' }, categoria: 'lojista' })).toMatchObject({
      status: 400,
      corpo: { erro: 'pedido-invalido', mensagem: 'CNPJ: CNPJ inválido. Confira os números e as letras.' },
    });
    expect(await chamar('salvar', { dados: { razaoSocial: 'x' }, categoria: 'lojista' })).toMatchObject({ status: 400, corpo: { mensagem: 'Os dados do cliente vieram incompletos.' } });
    expect(await chamar('salvar', { dados: CLIENTE_VALIDO, categoria: 'varejo' })).toMatchObject({ status: 400, corpo: { mensagem: 'Escolha a categoria: Lojista ou Atacado.' } });
    expect(await chamar('salvar', { dados: CLIENTE_VALIDO })).toMatchObject({ status: 400 });
    await chamar('salvar', { dados: CLIENTE_VALIDO, categoria: 'lojista' });
    expect(await chamar('salvar', { dados: outroCliente({ email: 'compras@boavista.com.br' }), categoria: 'lojista' })).toMatchObject({
      status: 409,
      corpo: { erro: 'email-repetido', mensagem: 'Já existe um cliente com este e-mail: Agropecuária Boa Vista Ltda.' },
    });
    expect((await chamar('lista')).corpo.clientes).toHaveLength(1);
    expect(resend.enviados()).toHaveLength(1);
  });

  it('alterar troca os dados e a categoria, sem mandar e-mail; o pedido pendente continua sem categoria', async () => {
    const { chamar, pendente, resend } = await ambiente();
    await chamar('salvar', { dados: CLIENTE_VALIDO, categoria: 'lojista' });
    const r = await chamar('salvar', { id: 1, dados: { ...CLIENTE_VALIDO, contato: 'Ana Lima' }, categoria: 'atacado' });
    expect([r.status, r.corpo.cliente.categoria, r.corpo.cliente.dados.contato, r.corpo.email]).toEqual([200, 'atacado', 'Ana Lima', undefined]);
    const { id } = await pendente();
    const corrigido = await chamar('salvar', { id, dados: outroCliente({ numero: '12' }), categoria: null });
    expect([corrigido.status, corrigido.corpo.cliente.situacao, corrigido.corpo.cliente.categoria]).toEqual([200, 'pendente', null]);
    expect(await chamar('salvar', { id: 99, dados: CLIENTE_VALIDO, categoria: 'lojista' })).toMatchObject({ status: 404, corpo: { erro: 'cliente-inexistente' } });
    expect(resend.enviados()).toHaveLength(1);
  });

  it('aprovar: o pendente vira ativo na categoria escolhida e recebe o e-mail de aprovação; de novo, 409', async () => {
    const { chamar, pendente, resend } = await ambiente();
    const { id } = await pendente();
    const r = await chamar('aprovar', { id, categoria: 'lojista' });
    expect([r.status, r.corpo.cliente.situacao, r.corpo.cliente.categoria, r.corpo.email]).toEqual([200, 'ativo', 'lojista', 'enviado']);
    expect(resend.enviados().map((e) => [e.to[0], e.subject])).toEqual([['joao@petexemplo.com.br', 'Cadastro aprovado na Loja de Teste']]);
    expect(await chamar('aprovar', { id, categoria: 'atacado' })).toMatchObject({ status: 409, corpo: { erro: 'situacao-mudou' } });
    expect(await chamar('aprovar', { id: 99, categoria: 'atacado' })).toMatchObject({ status: 404 });
    expect(await chamar('aprovar', { id: '1', categoria: 'atacado' })).toMatchObject({ status: 400, corpo: { mensagem: 'Informe o cliente.' } });
  });

  it('recusar: apaga o pedido pendente e manda o e-mail de recusa; um cliente ativo não é recusado', async () => {
    const { chamar, pendente, resend } = await ambiente();
    const { id } = await pendente();
    expect(await chamar('recusar', { id })).toMatchObject({ status: 200, corpo: { cliente: null, email: 'enviado' } });
    expect(resend.enviados().map((e) => e.subject)).toEqual(['Seu pedido de cadastro na Loja de Teste']);
    expect((await chamar('lista')).corpo.clientes).toEqual([]);
    const ativo = (await chamar('salvar', { dados: CLIENTE_VALIDO, categoria: 'lojista' })).corpo.cliente as ClienteDoPainel;
    expect(await chamar('recusar', { id: ativo.id })).toMatchObject({ status: 409 });
    expect(await chamar('recusar', { id })).toMatchObject({ status: 404 });
    expect((await chamar('lista')).corpo.clientes).toHaveLength(1);
  });

  it('bloquear e desbloquear: só a partir da situação certa', async () => {
    const { chamar, pendente } = await ambiente();
    await chamar('salvar', { dados: CLIENTE_VALIDO, categoria: 'lojista' });
    expect((await chamar('bloquear', { id: 1, bloqueado: true })).corpo.cliente.situacao).toBe('bloqueado');
    expect(await chamar('bloquear', { id: 1, bloqueado: true })).toMatchObject({ status: 409 });
    expect((await chamar('bloquear', { id: 1, bloqueado: false })).corpo.cliente).toMatchObject({ situacao: 'ativo', categoria: 'lojista' });
    const { id } = await pendente();
    expect(await chamar('bloquear', { id, bloqueado: true })).toMatchObject({ status: 409 });
    expect(await chamar('bloquear', { id: 1 })).toMatchObject({ status: 400, corpo: { mensagem: 'Diga se é para bloquear ou desbloquear.' } });
  });

  it('excluir apaga na hora (204); de novo, 404', async () => {
    const { chamar } = await ambiente();
    await chamar('salvar', { dados: CLIENTE_VALIDO, categoria: 'lojista' });
    expect(await chamar('excluir', { id: 1 })).toEqual({ status: 204, cache: 'no-store', corpo: null });
    expect(await chamar('excluir', { id: 1 })).toMatchObject({ status: 404 });
    expect((await chamar('lista')).corpo.clientes).toEqual([]);
  });

  it('os POST exigem a origem do site, JSON e um corpo pequeno', async () => {
    const { chamar } = await ambiente();
    expect((await chamar('excluir', { id: 1 }, { origem: 'https://outro.site' })).status).toBe(403);
    expect((await chamar('excluir', { id: 1 }, { tipo: 'text/plain' })).status).toBe(415);
    expect((await chamar('salvar', { dados: { ...CLIENTE_VALIDO, razaoSocial: 'x'.repeat(9000) }, categoria: 'lojista' })).status).toBe(413);
    expect(await chamar('excluir', [1])).toMatchObject({ status: 400, corpo: { mensagem: 'Pedido inválido.' } });
  });
});
````

````diff
diff --git a/src/lib/api/roteador.test.ts b/src/lib/api/roteador.test.ts
index 4bbffd0..f08c5de 100644
--- a/src/lib/api/roteador.test.ts
+++ b/src/lib/api/roteador.test.ts
@@ -5,7 +5,7 @@ import { ROTAS, tratarApi } from './roteador';
 import { criarAmbienteComGithub, pedido } from './teste-api';
 
 describe('roteador da API', () => {
-  it('tem as 7 rotas do spec §10, com o método de cada uma', () => {
+  it('tem as 7 rotas do spec §10 e as 6 da tela Clientes, com o método de cada uma', () => {
     expect(Object.fromEntries(Object.entries(ROTAS).map(([nome, rota]) => [nome, rota.metodo]))).toEqual({
       login: 'POST',
       logout: 'POST',
@@ -14,9 +14,25 @@ describe('roteador da API', () => {
       publicar: 'POST',
       historico: 'GET',
       restaurar: 'POST',
+      'clientes/lista': 'GET',
+      'clientes/salvar': 'POST',
+      'clientes/aprovar': 'POST',
+      'clientes/recusar': 'POST',
+      'clientes/bloquear': 'POST',
+      'clientes/excluir': 'POST',
     });
   });
 
+  it('despacha as rotas com pasta (clientes/…), e uma pasta sem rota dá 404', async () => {
+    const amb = await criarAmbienteComGithub();
+    const cookie = await amb.cookieAberto();
+    const r = await tratarApi(pedido('/api/clientes/lista/', { metodo: 'GET', cookie }), amb.deps);
+    expect([r.status, (await r.json()).clientes]).toEqual([200, []]);
+    for (const caminho of ['/api/clientes', '/api/clientes/nada', '/api/estado/lista', '/api/clientes/lista/x']) {
+      expect([caminho, (await tratarApi(pedido(caminho, { metodo: 'GET', cookie }), amb.deps)).status]).toEqual([caminho, 404]);
+    }
+  });
+
   it('despacha pelo caminho e pelo método (com ou sem barra no fim)', async () => {
     const amb = await criarAmbienteComGithub();
     const cookie = await amb.cookieAberto();
@@ -57,7 +73,7 @@ describe('roteador da API', () => {
 
 describe('adaptadores de functions/api', () => {
   const dir = path.join(process.cwd(), 'functions', 'api');
-  const arquivos = fs.readdirSync(dir).filter((f) => f.endsWith('.ts'));
+  const arquivos = (fs.readdirSync(dir, { recursive: true }) as string[]).map((f) => f.replaceAll('\\', '/')).filter((f) => f.endsWith('.ts'));
 
   it('há um arquivo por rota, e só um', () => {
     expect(arquivos.map((a) => a.replace(/\.ts$/, '')).sort()).toEqual(Object.keys(ROTAS).sort());
````

````diff
diff --git a/src/lib/api/independencia.test.ts b/src/lib/api/independencia.test.ts
index a065931..e7cf00d 100644
--- a/src/lib/api/independencia.test.ts
+++ b/src/lib/api/independencia.test.ts
@@ -29,14 +29,13 @@ function grafoDe(entrada: string, visitados = new Set<string>()): Set<string> {
 }
 
 const raiz = process.cwd();
-const funcoes = fs
-  .readdirSync(path.join(raiz, 'functions', 'api'))
+const funcoes = (fs.readdirSync(path.join(raiz, 'functions', 'api'), { recursive: true }) as string[])
   .filter((f) => f.endsWith('.ts'))
   .map((f) => path.join(raiz, 'functions', 'api', f));
 
 describe('a API roda nos Workers, sem Node', () => {
-  it('há 7 Pages Functions para conferir', () => {
-    expect(funcoes).toHaveLength(7);
+  it('há 13 Pages Functions para conferir (7 do painel e 6 da tela Clientes)', () => {
+    expect(funcoes).toHaveLength(13);
   });
 
   it.each(funcoes.map((f) => [path.basename(f), f]))('%s: nada do que ela carrega usa Node nem pacotes de fora', (_nome, entrada) => {
````

````diff
diff --git a/scripts/painel/servidor.test.ts b/scripts/painel/servidor.test.ts
index d0f3140..5bd7d7a 100644
--- a/scripts/painel/servidor.test.ts
+++ b/scripts/painel/servidor.test.ts
@@ -2,6 +2,7 @@ import fs from 'node:fs';
 import os from 'node:os';
 import path from 'node:path';
 import { afterEach, beforeEach, describe, expect, it } from 'vitest';
+import { CLIENTE_VALIDO } from '../../src/lib/clientes/teste-clientes';
 import { conteudoExemplo } from '../../src/lib/conteudo/exemplo';
 import { arquivosDeConteudo } from '../../src/lib/api/teste-github';
 import type { EstadoApi } from '../../src/lib/api/tipos';
@@ -143,4 +144,23 @@ describe('servidor local do painel', () => {
     expect((await r.json()).sha).toBe(github.cabeca());
     expect(github.texto('content/config.json')).toBe('{"externo":1}');
   });
+
+  it('a tela Clientes funciona sem conta nenhuma: o banco e a caixa de saída dos e-mails são de mentira', async () => {
+    const { url, chamar, entrar } = await subir({ rotasDeTeste: true });
+    const cookie = await entrar();
+    const pendente = await fetch(`${url}/__teste/cliente-pendente`, { method: 'POST', body: JSON.stringify(CLIENTE_VALIDO) });
+    const { id } = (await pendente.json()) as { id: number };
+    const aprovado = await chamar('/api/clientes/aprovar', { method: 'POST', cookie, body: JSON.stringify({ id, categoria: 'lojista' }) });
+    expect((await aprovado.json()).email).toBe('enviado');
+    const caixa = (await (await fetch(`${url}/__teste/emails`)).json()) as { to: string[]; reply_to: string; text: string }[];
+    expect(caixa.map((e) => [e.to, e.reply_to])).toEqual([[['compras@boavista.com.br'], 'pacce@pacce.com.br']]);
+    expect(caixa[0].text).toContain(`${url}/entrar`);
+    expect((await fetch(`${url}/__teste/cliente-pendente`, { method: 'POST', body: '{}' })).status).toBe(400);
+  });
+
+  it('a caixa de saída e o pedido pendente de teste ficam desligados por padrão', async () => {
+    const { url } = await subir();
+    expect((await fetch(`${url}/__teste/emails`)).status).toBe(404);
+    expect((await fetch(`${url}/__teste/cliente-pendente`, { method: 'POST', body: JSON.stringify(CLIENTE_VALIDO) })).status).toBe(404);
+  });
 });
````

- [ ] **Passo 2: rode e veja falhar**

```bash
npx vitest run src/lib/api/clientes.test.ts src/lib/api/roteador.test.ts src/lib/api/independencia.test.ts scripts/painel/servidor.test.ts
```

Esperado: `Test Files  4 failed (4)` e `Tests  16 failed | 31 passed (47)`: as rotas `clientes/*` ainda dão 404, o roteador tem 7 rotas, há 7 Functions e o ambiente de teste ainda não tem banco nem Resend.

- [ ] **Passo 3: os tratadores, o roteador, as Functions, o ambiente de teste e o painel local**

`src/lib/api/clientes.ts`:

````ts
import { CAMPOS_DO_CLIENTE, lerDadosDoCliente, validarDadosDoCliente, type DadosDoCliente } from '../clientes/dados';
import { CATEGORIAS_DE_PRECO, type CategoriaDePreco } from '../precos/categorias';
import type { BancoD1, Dependencias } from './ambiente';
import { prepararBanco } from './banco';
import { alterarCliente, apagarCliente, inserirCliente, listarClientes, mudarSituacao, obterCliente } from './clientes-no-banco';
import { lerJson } from './corpo';
import { emailLigado, enviarEmail } from './email';
import { emailDeAprovacao, emailDeBoasVindas, emailDeRecusa, type ContextoDoEmail } from './emails-de-clientes';
import { exigirAmbiente, exigirJson, exigirOrigem, exigirSessao } from './protecao';
import { comTratamento, ErroApi, respostaJson, respostaVazia } from './respostas';
import type { ListaDeClientes, RespostaDeCliente } from './tipos';

/** Os dados de um cliente cabem com folga em 8 KB. */
const LIMITE_DO_CORPO = 8 * 1024;

const invalido = (mensagem: string) => new ErroApi(400, 'pedido-invalido', mensagem);
const inexistente = () => new ErroApi(404, 'cliente-inexistente', 'Este cliente não existe mais. Atualize a lista.');
const mudou = () => new ErroApi(409, 'situacao-mudou', 'Este cliente mudou em outra tela. Atualize a lista.');

/** O banco, já na última versão do esquema. Sem o binding `DB` (nas prévias, ou antes de criar o banco): 500 dizendo o que falta. */
async function banco(deps: Dependencias): Promise<BancoD1> {
  exigirAmbiente(deps.env, ['DB']);
  await prepararBanco(deps.env.DB!);
  return deps.env.DB!;
}

/** Os POST das telas do painel: o Origin, o JSON, a sessão do painel e um corpo que é um objeto. */
async function receber(request: Request, deps: Dependencias): Promise<Record<string, unknown>> {
  exigirOrigem(request);
  exigirJson(request);
  await exigirSessao(request, deps);
  const corpo = await lerJson(request, LIMITE_DO_CORPO);
  if (typeof corpo !== 'object' || corpo === null || Array.isArray(corpo)) throw invalido('Pedido inválido.');
  return corpo as Record<string, unknown>;
}

function lerId(valor: unknown): number {
  if (typeof valor !== 'number' || !Number.isSafeInteger(valor) || valor < 1) throw invalido('Informe o cliente.');
  return valor;
}

function lerCategoria(valor: unknown): CategoriaDePreco {
  if (!(CATEGORIAS_DE_PRECO as readonly unknown[]).includes(valor)) throw invalido('Escolha a categoria: Lojista ou Atacado.');
  return valor as CategoriaDePreco;
}

/** Os dados conferidos com as mesmas regras do formulário: a mensagem diz o primeiro campo errado. */
function lerDados(valor: unknown): DadosDoCliente {
  const dados = lerDadosDoCliente(valor);
  if (!dados) throw invalido('Os dados do cliente vieram incompletos.');
  const erros = validarDadosDoCliente(dados);
  const primeiro = CAMPOS_DO_CLIENTE.find(({ campo }) => erros[campo]);
  if (primeiro) throw invalido(`${primeiro.rotulo}: ${erros[primeiro.campo]}`);
  return dados;
}

/** Os links dos e-mails apontam para o próprio site que recebeu o pedido. */
const contexto = (request: Request, deps: Dependencias): ContextoDoEmail => ({ loja: deps.loja, origem: new URL(request.url).origin });

/** `GET /api/clientes/lista` (spec da fase 8, §7.5): todos os clientes e se os e-mails estão ligados. */
export function manipularListaDeClientes(request: Request, deps: Dependencias): Promise<Response> {
  return comTratamento(async () => {
    await exigirSessao(request, deps);
    const lista: ListaDeClientes = { clientes: await listarClientes(await banco(deps)), emailLigado: emailLigado(deps.env) };
    return respostaJson(lista);
  });
}

/** `POST /api/clientes/salvar`: `{ dados, categoria }` cadastra um cliente ativo e manda as boas-vindas; com `id`, altera. */
export function manipularSalvarCliente(request: Request, deps: Dependencias): Promise<Response> {
  return comTratamento(async () => {
    const corpo = await receber(request, deps);
    const dados = lerDados(corpo.dados);
    if (corpo.id === undefined) {
      const categoria = lerCategoria(corpo.categoria);
      const cliente = await inserirCliente(await banco(deps), { dados, situacao: 'ativo', categoria, emailConfirmado: false, agora: deps.agora() });
      const email = await enviarEmail(deps, emailDeBoasVindas(cliente.dados, contexto(request, deps)));
      return respostaJson({ cliente, email } satisfies RespostaDeCliente);
    }
    const id = lerId(corpo.id);
    const db = await banco(deps);
    const atual = await obterCliente(db, id);
    if (!atual) throw inexistente();
    // A categoria de um pedido pendente só vem na aprovação.
    const categoria = atual.situacao === 'pendente' ? null : lerCategoria(corpo.categoria);
    const cliente = await alterarCliente(db, id, dados, categoria, deps.agora());
    if (!cliente) throw inexistente();
    return respostaJson({ cliente } satisfies RespostaDeCliente);
  });
}

/** `POST /api/clientes/aprovar`: `{ id, categoria }`. O pedido pendente vira cliente ativo, e o e-mail de aprovação sai. */
export function manipularAprovarCliente(request: Request, deps: Dependencias): Promise<Response> {
  return comTratamento(async () => {
    const corpo = await receber(request, deps);
    const id = lerId(corpo.id);
    const categoria = lerCategoria(corpo.categoria);
    const db = await banco(deps);
    const cliente = await mudarSituacao(db, id, 'pendente', 'ativo', categoria, deps.agora());
    if (!cliente) throw (await obterCliente(db, id)) ? mudou() : inexistente();
    const email = await enviarEmail(deps, emailDeAprovacao(cliente.dados, contexto(request, deps)));
    return respostaJson({ cliente, email } satisfies RespostaDeCliente);
  });
}

/** `POST /api/clientes/recusar`: `{ id }`. Apaga o pedido pendente (spec §7.9) e manda o e-mail de recusa. */
export function manipularRecusarCliente(request: Request, deps: Dependencias): Promise<Response> {
  return comTratamento(async () => {
    const corpo = await receber(request, deps);
    const id = lerId(corpo.id);
    const db = await banco(deps);
    const atual = await obterCliente(db, id);
    if (!atual) throw inexistente();
    if (!(await apagarCliente(db, id, 'pendente'))) throw mudou();
    const email = await enviarEmail(deps, emailDeRecusa(atual.dados, contexto(request, deps)));
    return respostaJson({ cliente: null, email } satisfies RespostaDeCliente);
  });
}

/** `POST /api/clientes/bloquear`: `{ id, bloqueado }`. Bloqueia um cliente ativo ou desbloqueia um bloqueado. */
export function manipularBloquearCliente(request: Request, deps: Dependencias): Promise<Response> {
  return comTratamento(async () => {
    const corpo = await receber(request, deps);
    const id = lerId(corpo.id);
    if (typeof corpo.bloqueado !== 'boolean') throw invalido('Diga se é para bloquear ou desbloquear.');
    const db = await banco(deps);
    const cliente = corpo.bloqueado
      ? await mudarSituacao(db, id, 'ativo', 'bloqueado', null, deps.agora())
      : await mudarSituacao(db, id, 'bloqueado', 'ativo', null, deps.agora());
    if (!cliente) throw (await obterCliente(db, id)) ? mudou() : inexistente();
    return respostaJson({ cliente } satisfies RespostaDeCliente);
  });
}

/** `POST /api/clientes/excluir`: `{ id }` → 204. Apaga o cliente na hora (spec §7.9). */
export function manipularExcluirCliente(request: Request, deps: Dependencias): Promise<Response> {
  return comTratamento(async () => {
    const corpo = await receber(request, deps);
    const id = lerId(corpo.id);
    if (!(await apagarCliente(await banco(deps), id))) throw inexistente();
    return respostaVazia(204);
  });
}
````

````diff
diff --git a/src/lib/api/roteador.ts b/src/lib/api/roteador.ts
index 0d865f9..6098719 100644
--- a/src/lib/api/roteador.ts
+++ b/src/lib/api/roteador.ts
@@ -1,5 +1,13 @@
 import type { Dependencias } from './ambiente';
 import { manipularBlob } from './blob';
+import {
+  manipularAprovarCliente,
+  manipularBloquearCliente,
+  manipularExcluirCliente,
+  manipularListaDeClientes,
+  manipularRecusarCliente,
+  manipularSalvarCliente,
+} from './clientes';
 import { manipularEstado } from './estado';
 import { manipularHistorico } from './historico';
 import { manipularLogin, manipularLogout } from './login';
@@ -10,7 +18,10 @@ import { manipularRestaurar } from './restaurar';
 export type Tratador = (request: Request, deps: Dependencias) => Promise<Response>;
 export type Rota = { metodo: 'GET' | 'POST'; tratar: Tratador };
 
-/** As rotas da API (spec §10). Um arquivo em `functions/api/` por rota chama o tratador daqui. */
+/**
+ * As rotas da API (spec §10). Um arquivo em `functions/api/` por rota chama o tratador daqui: `clientes/lista` fica em
+ * `functions/api/clientes/lista.ts`. As de `clientes/` servem a tela Clientes do painel (spec da fase 8, §7.5).
+ */
 export const ROTAS = {
   login: { metodo: 'POST', tratar: manipularLogin },
   logout: { metodo: 'POST', tratar: manipularLogout },
@@ -19,13 +30,19 @@ export const ROTAS = {
   publicar: { metodo: 'POST', tratar: manipularPublicar },
   historico: { metodo: 'GET', tratar: manipularHistorico },
   restaurar: { metodo: 'POST', tratar: manipularRestaurar },
+  'clientes/lista': { metodo: 'GET', tratar: manipularListaDeClientes },
+  'clientes/salvar': { metodo: 'POST', tratar: manipularSalvarCliente },
+  'clientes/aprovar': { metodo: 'POST', tratar: manipularAprovarCliente },
+  'clientes/recusar': { metodo: 'POST', tratar: manipularRecusarCliente },
+  'clientes/bloquear': { metodo: 'POST', tratar: manipularBloquearCliente },
+  'clientes/excluir': { metodo: 'POST', tratar: manipularExcluirCliente },
 } as const satisfies Record<string, Rota>;
 
 export type NomeDeRota = keyof typeof ROTAS;
 
 /** Escolhe o tratador pelo caminho e pelo método. Usado pelo servidor local; na Cloudflare, o roteamento é o dos arquivos de `functions/`. */
 export function tratarApi(request: Request, deps: Dependencias): Promise<Response> {
-  const nome = /^\/api\/([a-z]+)\/?$/.exec(new URL(request.url).pathname)?.[1] ?? '';
+  const nome = /^\/api\/([a-z]+(?:\/[a-z]+)?)\/?$/.exec(new URL(request.url).pathname)?.[1] ?? '';
   if (!Object.hasOwn(ROTAS, nome)) return Promise.resolve(respostaDeErro(new ErroApi(404, 'rota-inexistente', 'Rota inexistente.')));
   const rota: Rota = ROTAS[nome as NomeDeRota];
   if (request.method !== rota.metodo) {
````

`functions/api/clientes/lista.ts`:

````ts
import { dependenciasPadrao, type ContextoPages } from '../../../src/lib/api/ambiente';
import { ROTAS } from '../../../src/lib/api/roteador';

export const onRequestGet = (contexto: ContextoPages) => ROTAS['clientes/lista'].tratar(contexto.request, dependenciasPadrao(contexto.env));
````

`functions/api/clientes/salvar.ts`:

````ts
import { dependenciasPadrao, type ContextoPages } from '../../../src/lib/api/ambiente';
import { ROTAS } from '../../../src/lib/api/roteador';

export const onRequestPost = (contexto: ContextoPages) => ROTAS['clientes/salvar'].tratar(contexto.request, dependenciasPadrao(contexto.env));
````

`functions/api/clientes/aprovar.ts`:

````ts
import { dependenciasPadrao, type ContextoPages } from '../../../src/lib/api/ambiente';
import { ROTAS } from '../../../src/lib/api/roteador';

export const onRequestPost = (contexto: ContextoPages) => ROTAS['clientes/aprovar'].tratar(contexto.request, dependenciasPadrao(contexto.env));
````

`functions/api/clientes/recusar.ts`:

````ts
import { dependenciasPadrao, type ContextoPages } from '../../../src/lib/api/ambiente';
import { ROTAS } from '../../../src/lib/api/roteador';

export const onRequestPost = (contexto: ContextoPages) => ROTAS['clientes/recusar'].tratar(contexto.request, dependenciasPadrao(contexto.env));
````

`functions/api/clientes/bloquear.ts`:

````ts
import { dependenciasPadrao, type ContextoPages } from '../../../src/lib/api/ambiente';
import { ROTAS } from '../../../src/lib/api/roteador';

export const onRequestPost = (contexto: ContextoPages) => ROTAS['clientes/bloquear'].tratar(contexto.request, dependenciasPadrao(contexto.env));
````

`functions/api/clientes/excluir.ts`:

````ts
import { dependenciasPadrao, type ContextoPages } from '../../../src/lib/api/ambiente';
import { ROTAS } from '../../../src/lib/api/roteador';

export const onRequestPost = (contexto: ContextoPages) => ROTAS['clientes/excluir'].tratar(contexto.request, dependenciasPadrao(contexto.env));
````

````diff
diff --git a/src/lib/api/teste-api.ts b/src/lib/api/teste-api.ts
index c7d9fdd..2750785 100644
--- a/src/lib/api/teste-api.ts
+++ b/src/lib/api/teste-api.ts
@@ -1,7 +1,10 @@
 import { conteudoExemplo } from '../conteudo/exemplo';
 import type { Ambiente, Dependencias, LojaDaApi } from './ambiente';
+import { URL_DO_RESEND } from './email';
 import { ITERACOES_MINIMAS, gerarHashSenha } from './senha';
 import { cookieDeSessao } from './sessao';
+import { criarD1Falso, type D1Falso } from './teste-d1';
+import { criarResendFalso, type ResendFalso } from './teste-email';
 import { arquivosDeConteudo, criarGithubFalso, type ArquivosIniciais, type GithubFalso } from './teste-github';
 import { criarKvFalso, type KvFalso } from './teste-kv';
 
@@ -13,6 +16,7 @@ export const TOKEN_DE_TESTE = 'token-falso-so-para-testes';
 export const REPO_DE_TESTE = 'loja/catalogo';
 export const INSTANTE_INICIAL = Date.UTC(2026, 9, 2, 15, 0, 0);
 export const LOJA_DE_TESTE: LojaDaApi = { nome: 'Loja de Teste', email: 'loja@loja.test', whatsapp: '554935552636' };
+export const CHAVE_DO_RESEND_DE_TESTE = 'chave-do-resend-so-para-testes';
 
 export type AmbienteDeTeste = {
   deps: Dependencias;
@@ -93,13 +97,20 @@ export function arquivosDoRepositorioDeTeste(): ArquivosIniciais {
   return { ...arquivosDeConteudo(conteudoExemplo()), 'src/app/page.tsx': 'codigo' };
 }
 
-/** Ambiente de teste ligado a um GitHub falso, que faz o papel da rede. */
+/**
+ * Ambiente de teste ligado a um GitHub e a um Resend falsos, que fazem o papel da rede, e a um D1 em memória (o banco dos
+ * clientes). `extras` com `DB: undefined` ou `RESEND_API_KEY: undefined` simula o que ainda não foi configurado.
+ */
 export async function criarAmbienteComGithub(
   arquivos: ArquivosIniciais = arquivosDoRepositorioDeTeste(),
   extras: Partial<Ambiente> = {},
-): Promise<AmbienteDeTeste & { github: GithubFalso }> {
+): Promise<AmbienteDeTeste & { github: GithubFalso; banco: D1Falso; resend: ResendFalso }> {
   let github!: GithubFalso;
-  const ambiente = await criarAmbienteDeTeste(extras, (url, init) => github.fetch(url, init));
+  const banco = criarD1Falso();
+  const resend = criarResendFalso(CHAVE_DO_RESEND_DE_TESTE);
+  const ambiente = await criarAmbienteDeTeste({ DB: banco, RESEND_API_KEY: CHAVE_DO_RESEND_DE_TESTE, ...extras }, (url, init) =>
+    url === URL_DO_RESEND ? resend.fetch(url, init) : github.fetch(url, init),
+  );
   github = criarGithubFalso({ arquivos, agora: ambiente.deps.agora });
-  return { ...ambiente, github };
+  return { ...ambiente, github, banco, resend };
 }
````

````diff
diff --git a/scripts/painel/servidor.ts b/scripts/painel/servidor.ts
index 76845db..04e69e9 100644
--- a/scripts/painel/servidor.ts
+++ b/scripts/painel/servidor.ts
@@ -2,9 +2,15 @@ import { randomBytes } from 'node:crypto';
 import http from 'node:http';
 import type { AddressInfo } from 'node:net';
 import { Readable } from 'node:stream';
+import { lerDadosDoCliente } from '../../src/lib/clientes/dados';
 import type { Ambiente, Dependencias } from '../../src/lib/api/ambiente';
+import { prepararBanco } from '../../src/lib/api/banco';
+import { inserirCliente } from '../../src/lib/api/clientes-no-banco';
+import { URL_DO_RESEND } from '../../src/lib/api/email';
 import { tratarApi } from '../../src/lib/api/roteador';
 import { gerarHashSenha, ITERACOES_MINIMAS } from '../../src/lib/api/senha';
+import { criarD1Falso } from '../../src/lib/api/teste-d1';
+import { criarResendFalso, type ResendFalso } from '../../src/lib/api/teste-email';
 import { criarKvFalso } from '../../src/lib/api/teste-kv';
 import { criarGithubFalso, type ArquivosIniciais, type GithubFalso } from '../../src/lib/api/teste-github';
 import { servirEstatico } from '../servidor/estatico';
@@ -19,18 +25,27 @@ export type OpcoesDoServidor = {
   arquivos: ArquivosIniciais;
   /** Quanto o "build" demora para colocar uma publicação no ar em `/versao.json`. */
   atrasoDoBuildMs?: number;
-  /** Liga `/__teste/*` (ver o que há no repositório de mentira, baixar um arquivo dele e simular um commit de outra pessoa). */
+  /**
+   * Liga `/__teste/*`: ver o que há no repositório de mentira, baixar um arquivo dele, simular um commit de outra pessoa, ler
+   * a caixa de saída dos e-mails e criar um pedido de cadastro pendente (como se tivesse vindo do site).
+   */
   rotasDeTeste?: boolean;
 };
 
-export type ServidorDoPainel = { url: string; github: GithubFalso; fechar: () => Promise<void> };
+export type ServidorDoPainel = { url: string; github: GithubFalso; resend: ResendFalso; fechar: () => Promise<void> };
 
 const TOKEN = 'token-falso-do-servidor-local';
+const CHAVE_DO_RESEND = 'chave-falsa-do-servidor-local';
 
-/** A API de verdade (`src/lib/api`) atrás de um servidor Node, com o GitHub e o KV de mentira. Serve `out/` e simula o build em `/versao.json`. */
+/**
+ * A API de verdade (`src/lib/api`) atrás de um servidor Node, com o GitHub, o KV, o D1 e o Resend de mentira (os e-mails
+ * ficam numa caixa de saída em memória). Serve `out/` e simula o build em `/versao.json`.
+ */
 export async function iniciarServidorDoPainel(opcoes: OpcoesDoServidor): Promise<ServidorDoPainel> {
   const { atrasoDoBuildMs = 0, rotasDeTeste = false } = opcoes;
   const github = criarGithubFalso({ arquivos: opcoes.arquivos, token: TOKEN });
+  const resend = criarResendFalso(CHAVE_DO_RESEND);
+  const banco = criarD1Falso();
   const env: Ambiente = {
     ADMIN_SENHA_HASH: await gerarHashSenha(opcoes.senha, ITERACOES_MINIMAS),
     SESSAO_SEGREDO: randomBytes(32).toString('base64'),
@@ -39,12 +54,14 @@ export async function iniciarServidorDoPainel(opcoes: OpcoesDoServidor): Promise
     GITHUB_BRANCH: 'main',
     GITHUB_API_URL: 'https://github.invalid',
     LIMITES: criarKvFalso(),
+    DB: banco,
+    RESEND_API_KEY: CHAVE_DO_RESEND,
   };
   const config = JSON.parse(String(opcoes.arquivos['content/config.json'])) as { loja: Dependencias['loja'] };
   const deps: Dependencias = {
     env,
     loja: { nome: config.loja.nome, email: config.loja.email, whatsapp: config.loja.whatsapp },
-    fetch: (url, init) => github.fetch(url, init),
+    fetch: (url, init) => (url === URL_DO_RESEND ? resend.fetch(url, init) : github.fetch(url, init)),
     agora: () => Date.now(),
     esperar: (ms) => new Promise((resolver) => setTimeout(resolver, ms)),
   };
@@ -115,6 +132,15 @@ export async function iniciarServidorDoPainel(opcoes: OpcoesDoServidor): Promise
         acompanharBuild();
         return await json(res, { sha });
       }
+      if (rotasDeTeste && pathname === '/__teste/emails') return await json(res, resend.enviados());
+      if (rotasDeTeste && pathname === '/__teste/cliente-pendente' && req.method === 'POST') {
+        // Um pedido de cadastro como o do site (fase 8b2), com o e-mail já confirmado: vai direto para o banco.
+        const dados = lerDadosDoCliente(await new Response(Readable.toWeb(req) as ReadableStream<Uint8Array>).json());
+        if (!dados) return await json(res, { erro: 'dados inválidos' }, 400);
+        await prepararBanco(banco);
+        const cliente = await inserirCliente(banco, { dados, situacao: 'pendente', categoria: null, emailConfirmado: true, agora: Date.now() });
+        return await json(res, { id: cliente.id });
+      }
       servirEstatico(opcoes.raiz, req, res);
     } catch (e) {
       console.error('Falha no servidor local:', e instanceof Error ? e.message : e);
@@ -127,6 +153,7 @@ export async function iniciarServidorDoPainel(opcoes: OpcoesDoServidor): Promise
   return {
     url: `http://127.0.0.1:${port}`,
     github,
+    resend,
     fechar: () =>
       new Promise((resolver) => {
         servidor.closeAllConnections();
````

- [ ] **Passo 4: rode e veja passar**

```bash
npx vitest run src/lib/api/clientes.test.ts src/lib/api/roteador.test.ts src/lib/api/independencia.test.ts scripts/painel/servidor.test.ts
npx tsc --noEmit
```

Esperado: `Test Files  4 passed (4)` e `Tests  59 passed (59)`; `tsc` sem saída.

- [ ] **Passo 5: rode a suíte inteira** (o ambiente de teste mudou para todos)

```bash
npx vitest run
```

Esperado: `Test Files  175 passed (175)` e `Tests  1663 passed (1663)`.

- [ ] **Passo 6: commit**

```bash
git add functions src/lib/api scripts/painel
git commit -m "feat: API da tela Clientes (listar, cadastrar, alterar, aprovar, recusar, bloquear e excluir) e o painel local com banco e e-mail de mentira"
```

---

### Task 6: a tela Clientes, com os pedidos e a lista

**A tela `/admin/clientes`:**
- **Título e avisos:** o título vem com "O que você faz aqui vale na hora, sem Publicar". Os avisos são estes:
  - os e-mails desligados;
  - o banco não ligado, sem "Tentar de novo";
  - a falta de rede, com "Tentar de novo".
- **"Aguardando aprovação (N)":** um cartão por pedido, com os dados, o aviso "CNPJ já cadastrado em …" e os botões:
  - "Aprovar como Lojista";
  - "Aprovar como Atacado";
  - "Recusar…", com confirmação.
- **"Clientes cadastrados (N)":** a busca e a lista em ordem alfabética.

Depois de cada ação, a tela mostra a frase do que aconteceu, com o e-mail, e põe o foco nela.

**O menu:**
- ganha "Clientes" depois de "Preços";
- mostra quantos pedidos esperam: o molde lê ao abrir, e a tela atualiza pelo contexto `ContextoDosPendentes`;
- no celular, os 7 rótulos usam a Archivo a 62,5%, com 10 px abaixo de 360 px. Foi medido no protótipo: a 75% e 11 px, "Produtos" e "Histórico" passavam da largura em 304 px e em 360 px.

`api.ts` passa a exportar o `pedirNaApi` e o `lerJsonDaApi`, que já existiam dentro de `criarClienteApi`, para a API da tela Clientes usar os mesmos erros.

**Arquivos:**
- Modificar: `src/lib/painel/api.ts`, `src/lib/painel/navegacao.ts`, `src/lib/painel/teste-painel.ts` e `src/componentes/painel/MoldeDoPainel.tsx`
- Criar:
  - `src/lib/painel/api-clientes.ts` e `src/lib/painel/clientes.ts`;
  - `src/componentes/painel/PendentesDeClientes.tsx`, `src/componentes/painel/CartaoDePendente.tsx` e `src/componentes/painel/TelaDeClientes.tsx`;
  - `src/app/admin/(painel)/clientes/page.tsx`.
- Testes:
  - criar `src/lib/painel/api-clientes.test.ts`, `src/lib/painel/clientes.test.ts` e `src/componentes/painel/TelaDeClientes.test.tsx`;
  - modificar `src/lib/painel/navegacao.test.ts` e `src/componentes/painel/MoldeDoPainel.test.tsx`.

**Interfaces:**
- Consome: Tasks 2, 4 e 5. Os testes de tela usam `ServidorDeTeste.clientes` e `ServidorDeTeste.pedidoDeCadastro(dados)`.
- Produz:
  - em `api.ts`: `pedirNaApi(buscar, metodo, caminho, corpo?)`, `lerJsonDaApi<T>(resposta)` e o tipo `Buscar`, agora exportado;
  - em `api-clientes.ts`: `ApiDeClientes` (`lista`, `salvar`, `aprovar`, `recusar`, `bloquear`, `excluir`) e `criarApiDeClientes(buscar?)`;
  - em `clientes.ts`: `pedidosPendentes`, `clientesDaLista(clientes, busca)`, `cnpjRepetidoEm`, `textoDoEmail` e `AVISOS` (as frases das ações);
  - `ContextoDosPendentes` e `usePendentes()`;
  - `CartaoDePendente` (`aoCorrigir` é opcional: a Task 7 liga);
  - `TelaDeClientes({ api? })`.

- [ ] **Passo 1: escreva os testes**

`src/lib/painel/clientes.test.ts`:

````ts
import { describe, expect, it } from 'vitest';
import type { ClienteDoPainel } from '../api/tipos';
import { normalizarDadosDoCliente } from '../clientes/dados';
import { CLIENTE_VALIDO, outroCliente } from '../clientes/teste-clientes';
import { AVISOS, clientesDaLista, cnpjRepetidoEm, pedidosPendentes, textoDoEmail } from './clientes';

let proximo = 1;
function cliente(mudanca: Partial<ClienteDoPainel> = {}, dados = CLIENTE_VALIDO): ClienteDoPainel {
  return { id: proximo++, situacao: 'ativo', categoria: 'lojista', dados: normalizarDadosDoCliente(dados), emailConfirmado: true, criadoEm: '2026-10-24T15:00:00.000Z', ...mudanca };
}

describe('tela Clientes: lista, busca e avisos', () => {
  const boaVista = cliente();
  const petShop = cliente({ situacao: 'bloqueado' }, outroCliente());
  const acougue = cliente({}, outroCliente({ razaoSocial: 'Açougue Central', email: 'acougue@central.com.br', cnpj: '12.ABC.345/01DE-35' }));
  const pedido2 = cliente({ id: 20, situacao: 'pendente', categoria: null }, outroCliente({ email: 'b@b.com' }));
  const pedido1 = cliente({ id: 10, situacao: 'pendente', categoria: null }, outroCliente({ email: 'a@a.com' }));
  const todos = [boaVista, petShop, acougue, pedido2, pedido1];

  it('os pendentes vêm à parte, do mais antigo para o mais novo', () => {
    expect(pedidosPendentes(todos).map((c) => c.id)).toEqual([10, 20]);
  });

  it('a lista tem ativos e bloqueados, em ordem alfabética', () => {
    expect(clientesDaLista(todos, '').map((c) => c.dados.razaoSocial)).toEqual(['Açougue Central', 'Agropecuária Boa Vista Ltda', 'Pet Shop Exemplo Ltda']);
  });

  it('a busca acha por nome sem acento, nome fantasia, e-mail e CNPJ com ou sem pontuação', () => {
    const achados = (busca: string) => clientesDaLista(todos, busca).map((c) => c.dados.razaoSocial);
    expect(achados('acougue')).toEqual(['Açougue Central']);
    expect(achados('BOA VISTA agro')).toEqual(['Agropecuária Boa Vista Ltda']);
    expect(achados('petexemplo')).toEqual(['Pet Shop Exemplo Ltda']);
    expect(achados('11.222.333')).toEqual(['Agropecuária Boa Vista Ltda']);
    expect(achados('12abc')).toEqual(['Açougue Central']);
    expect(achados('ninguém')).toEqual([]);
  });

  it('avisa o CNPJ repetido com o nome dos outros clientes, pendentes inclusive', () => {
    expect(cnpjRepetidoEm(petShop, todos)).toEqual(['Pet Shop Exemplo Ltda', 'Pet Shop Exemplo Ltda']);
    expect(cnpjRepetidoEm(boaVista, todos)).toEqual([]);
  });

  it('os avisos das ações dizem o que aconteceu com o e-mail', () => {
    expect(textoDoEmail('falhou', 'x@y.com', 'de aprovação')).toBe('O e-mail não foi enviado; avise o cliente pelo WhatsApp.');
    expect(AVISOS.aprovado(pedido1, 'atacado', 'enviado')).toBe('Pet Shop Exemplo Ltda aprovado como Atacado. O e-mail de aprovação foi enviado para a@a.com.');
    expect(AVISOS.recusado(pedido1, 'falhou')).toBe('Pedido de Pet Shop Exemplo Ltda recusado e apagado. O e-mail não foi enviado; avise o cliente pelo WhatsApp.');
    expect(AVISOS.cadastrado(boaVista, 'enviado')).toBe('Agropecuária Boa Vista Ltda cadastrado como Lojista. O e-mail de boas-vindas foi enviado para compras@boavista.com.br.');
    expect(AVISOS.bloqueado(boaVista)).toBe('Agropecuária Boa Vista Ltda bloqueado: não entra mais no site até ser desbloqueado.');
  });
});
````

`src/lib/painel/api-clientes.test.ts`:

````ts
import { describe, expect, it } from 'vitest';
import { CLIENTE_VALIDO, outroCliente } from '../clientes/teste-clientes';
import { ErroDaApi } from './api';
import { criarApiDeClientes } from './api-clientes';
import { criarServidorDeTeste } from './teste-painel';

describe('API da tela Clientes no painel', () => {
  it('lista, cadastra, aprova, bloqueia e exclui pela API de verdade', async () => {
    const s = await criarServidorDeTeste();
    await s.entrar();
    expect(await s.clientes.lista()).toEqual({ clientes: [], emailLigado: true });
    const { cliente, email } = await s.clientes.salvar({ dados: CLIENTE_VALIDO, categoria: 'lojista' });
    expect([cliente?.situacao, email]).toEqual(['ativo', 'enviado']);
    const pedido = await s.pedidoDeCadastro(outroCliente());
    expect((await s.clientes.aprovar(pedido.id, 'atacado')).cliente?.categoria).toBe('atacado');
    expect((await s.clientes.bloquear(cliente!.id, true)).cliente?.situacao).toBe('bloqueado');
    await s.clientes.excluir(cliente!.id);
    expect((await s.clientes.lista()).clientes.map((c) => c.id)).toEqual([pedido.id]);
  });

  it('a recusa do servidor vira ErroDaApi com a mensagem; sem sessão, a sessão expirou', async () => {
    const s = await criarServidorDeTeste();
    await s.entrar();
    const erro = await s.clientes.recusar(99).catch((e: unknown) => e);
    expect(erro).toBeInstanceOf(ErroDaApi);
    expect([(erro as ErroDaApi).status, (erro as ErroDaApi).message]).toEqual([404, 'Este cliente não existe mais. Atualize a lista.']);
    const semSessao = await criarServidorDeTeste();
    expect(((await semSessao.clientes.lista().catch((e: unknown) => e)) as ErroDaApi).sessaoExpirada).toBe(true);
  });

  it('sem rede, o erro é de rede', async () => {
    const api = criarApiDeClientes(() => Promise.reject(new TypeError('Failed to fetch')));
    expect(((await api.lista().catch((e: unknown) => e)) as ErroDaApi).codigo).toBe('rede');
  });
});
````

`src/componentes/painel/TelaDeClientes.test.tsx`:

````tsx
// @vitest-environment jsdom
import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { CLIENTE_VALIDO, outroCliente } from '@/lib/clientes/teste-clientes';
import { ErroDaApi } from '@/lib/painel/api';
import type { ApiDeClientes } from '@/lib/painel/api-clientes';
import { criarServidorDeTeste, type ServidorDeTeste } from '@/lib/painel/teste-painel';
import { TelaDeClientes } from './TelaDeClientes';
import { renderizarNoPainel } from './teste-central';

vi.mock('next/navigation', () => ({ useRouter: () => ({ push: vi.fn() }), usePathname: () => '/admin/clientes' }));

async function abrir(servidor?: ServidorDeTeste, api?: ApiDeClientes) {
  const s = servidor ?? (await criarServidorDeTeste());
  const painel = await renderizarNoPainel(<TelaDeClientes api={api ?? s.clientes} />, { servidor: s });
  // A primeira lista abre o banco de mentira: com a suíte inteira rodando, passa de 1 segundo.
  await waitFor(() => expect(screen.queryByText('Carregando os clientes…')).toBeNull(), { timeout: 10_000 });
  return { ...painel, servidor: s };
}

/** Um servidor com dois clientes cadastrados pela loja e um pedido de cadastro do site. */
async function comClientes() {
  const servidor = await criarServidorDeTeste();
  await servidor.entrar();
  await servidor.clientes.salvar({ dados: CLIENTE_VALIDO, categoria: 'lojista' });
  await servidor.clientes.salvar({ dados: outroCliente({ razaoSocial: 'Açougue Central', email: 'acougue@central.com.br', cnpj: '12.ABC.345/01DE-35' }), categoria: 'atacado' });
  const pedido = await servidor.pedidoDeCadastro(outroCliente({ cnpj: '11.222.333/0001-81' }));
  return { servidor, pedido };
}

describe('TelaDeClientes', () => {
  afterEach(() => vi.restoreAllMocks());

  it('sem clientes: diz que não há ninguém e não mostra a seção de pedidos', async () => {
    await abrir();
    expect(screen.getByRole('heading', { name: 'Clientes', level: 1 })).toBeInTheDocument();
    expect(screen.getByText('Nenhum cliente cadastrado ainda.')).toBeInTheDocument();
    expect(screen.queryByRole('region', { name: /Aguardando aprovação/ })).toBeNull();
  });

  it('mostra o pedido pendente com todos os dados e o aviso de CNPJ repetido, e a lista em ordem alfabética', async () => {
    const { servidor } = await comClientes();
    await abrir(servidor);
    const pendentes = screen.getByRole('region', { name: 'Aguardando aprovação (1)' });
    const cartao = within(pendentes).getByRole('article', { name: 'Pet Shop Exemplo Ltda' });
    expect(within(cartao).getByText('11.222.333/0001-81')).toBeInTheDocument();
    expect(within(cartao).getByText('joao@petexemplo.com.br')).toBeInTheDocument();
    expect(within(cartao).getByText('Rua Fortunato Melotto, 297 - Centro - Chapecó/SC - CEP 89665-000')).toBeInTheDocument();
    expect(within(cartao).getByText('CNPJ já cadastrado em Agropecuária Boa Vista Ltda.')).toBeInTheDocument();
    const lista = screen.getByRole('region', { name: 'Clientes cadastrados (2)' });
    expect(within(lista).getAllByRole('listitem').map((l) => l.textContent)).toEqual([
      'Açougue CentralChapecó/SC · Atacado',
      'Agropecuária Boa Vista LtdaBoa Vista AgroCapinzal/SC · Lojista',
    ]);
  });

  it('"Aprovar como Atacado" aprova na hora, diz que o e-mail saiu e tira o pedido da seção', async () => {
    const { servidor } = await comClientes();
    await abrir(servidor);
    fireEvent.click(screen.getByRole('button', { name: 'Aprovar como Atacado' }));
    const aviso = await screen.findByText(/aprovado como Atacado/);
    expect(aviso).toHaveTextContent('Pet Shop Exemplo Ltda aprovado como Atacado. O e-mail de aprovação foi enviado para joao@petexemplo.com.br.');
    await waitFor(() => expect(aviso).toHaveFocus());
    await waitFor(() => expect(screen.queryByRole('region', { name: /Aguardando aprovação/ })).toBeNull());
    expect(within(screen.getByRole('region', { name: 'Clientes cadastrados (3)' })).getByText('Pet Shop Exemplo Ltda')).toBeInTheDocument();
    expect(servidor.resend.enviados().at(-1)?.subject).toBe('Cadastro aprovado na Loja de Teste');
  });

  it('"Recusar…" pede confirmação e, confirmado, apaga o pedido e diz o que houve com o e-mail', async () => {
    const { servidor } = await comClientes();
    await abrir(servidor);
    fireEvent.click(screen.getByRole('button', { name: 'Recusar…' }));
    const dialogo = screen.getByRole('dialog', { name: 'Recusar o pedido de Pet Shop Exemplo Ltda?' });
    expect(within(dialogo).getByText(/joao@petexemplo.com.br recebe um e-mail/)).toBeInTheDocument();
    vi.spyOn(console, 'error').mockImplementation(() => {});
    servidor.resend.recusarAsProximas(1);
    fireEvent.click(within(dialogo).getByRole('button', { name: 'Recusar pedido' }));
    expect(await screen.findByText(/recusado e apagado/)).toHaveTextContent(
      'Pedido de Pet Shop Exemplo Ltda recusado e apagado. O e-mail não foi enviado; avise o cliente pelo WhatsApp.',
    );
    await waitFor(() => expect(screen.queryByRole('region', { name: /Aguardando aprovação/ })).toBeNull());
    expect((await servidor.clientes.lista()).clientes).toHaveLength(2);
  });

  it('a busca filtra por nome, e-mail ou CNPJ, e diz quando não acha', async () => {
    const { servidor } = await comClientes();
    await abrir(servidor);
    const lista = screen.getByRole('region', { name: 'Clientes cadastrados (2)' });
    fireEvent.change(screen.getByLabelText('Buscar'), { target: { value: 'acougue' } });
    expect(within(lista).getAllByRole('listitem').map((l) => l.textContent)).toEqual(['Açougue CentralChapecó/SC · Atacado']);
    fireEvent.change(screen.getByLabelText('Buscar'), { target: { value: '11222333' } });
    expect(within(lista).getAllByRole('listitem')).toHaveLength(1);
    fireEvent.change(screen.getByLabelText('Buscar'), { target: { value: 'ninguém' } });
    expect(within(lista).getByText('Nenhum cliente encontrado para "ninguém".')).toBeInTheDocument();
  });

  it('com os e-mails desligados, avisa que o cliente não recebe os avisos', async () => {
    const servidor = await criarServidorDeTeste(undefined, { RESEND_API_KEY: undefined });
    await abrir(servidor);
    expect(screen.getByText(/^Os e-mails ainda não estão ligados/)).toHaveAttribute('role', 'status');
  });

  it('sem o banco ligado, diz que falta o banco e onde está o passo a passo, sem "Tentar de novo"', async () => {
    const servidor = await criarServidorDeTeste(undefined, { DB: undefined });
    await abrir(servidor);
    expect(screen.getByRole('alert')).toHaveTextContent('A lista de clientes ainda não foi ligada: falta o banco de dados na Cloudflare.');
    expect(screen.queryByRole('button', { name: 'Tentar de novo' })).toBeNull();
  });

  it('uma recusa do servidor (o pedido mudou em outra aba) aparece como alerta e a lista é atualizada', async () => {
    const { servidor, pedido } = await comClientes();
    await abrir(servidor);
    await servidor.clientes.aprovar(pedido.id, 'lojista');
    fireEvent.click(screen.getByRole('button', { name: 'Aprovar como Atacado' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Este cliente mudou em outra tela. Atualize a lista.');
    await waitFor(() => expect(screen.queryByRole('region', { name: /Aguardando aprovação/ })).toBeNull());
  });

  it('sem rede, oferece "Tentar de novo"', async () => {
    const servidor = await criarServidorDeTeste();
    const api = { ...servidor.clientes, lista: () => Promise.reject(new ErroDaApi(0, 'rede', 'Sem conexão com o servidor. Confira a internet e tente de novo.')) };
    await renderizarNoPainel(<TelaDeClientes api={api} />, { servidor });
    expect(await screen.findByRole('alert')).toHaveTextContent('Sem conexão com o servidor.');
    expect(screen.getByRole('button', { name: 'Tentar de novo' })).toBeInTheDocument();
  });
});
````

````diff
diff --git a/src/lib/painel/navegacao.test.ts b/src/lib/painel/navegacao.test.ts
index 9129e48..d639313 100644
--- a/src/lib/painel/navegacao.test.ts
+++ b/src/lib/painel/navegacao.test.ts
@@ -37,12 +37,12 @@ describe('enderecoDeEntrada', () => {
 });
 
 describe('telas', () => {
-  it('são cinco, na ordem do spec §9.2', () => {
-    expect(TELAS.map((t) => t.rotulo)).toEqual(['Produtos', 'Preços', 'Linhas e categorias', 'Cores', 'Configurações', 'Histórico']);
+  it('são sete, na ordem do spec §9.2, com Clientes depois de Preços (fase 8b)', () => {
+    expect(TELAS.map((t) => t.rotulo)).toEqual(['Produtos', 'Preços', 'Clientes', 'Linhas e categorias', 'Cores', 'Configurações', 'Histórico']);
   });
 
   it('cada uma tem um nome curto para a barra do celular', () => {
-    expect(TELAS.map((t) => t.curto)).toEqual(['Produtos', 'Preços', 'Linhas', 'Cores', 'Config.', 'Histórico']);
+    expect(TELAS.map((t) => t.curto)).toEqual(['Produtos', 'Preços', 'Clientes', 'Linhas', 'Cores', 'Config.', 'Histórico']);
   });
 
   it('o editor de produto pertence a "Produtos"', () => {
````

````diff
diff --git a/src/componentes/painel/MoldeDoPainel.test.tsx b/src/componentes/painel/MoldeDoPainel.test.tsx
index 3f9c007..d22a8fe 100644
--- a/src/componentes/painel/MoldeDoPainel.test.tsx
+++ b/src/componentes/painel/MoldeDoPainel.test.tsx
@@ -4,6 +4,7 @@ import { beforeEach, describe, expect, it, vi } from 'vitest';
 import { ErroDaApi } from '@/lib/painel/api';
 import { definirProduto } from '@/lib/painel/rascunho';
 import { arquivosDoRepositorioDeTeste } from '@/lib/api/teste-api';
+import { CLIENTE_VALIDO, outroCliente } from '@/lib/clientes/teste-clientes';
 import { criarServidorDeTeste } from '@/lib/painel/teste-painel';
 import { MoldeDoPainel } from './MoldeDoPainel';
 import { renderizarNoPainel } from './teste-central';
@@ -26,13 +27,14 @@ beforeEach(() => {
 const tela = <MoldeDoPainel><h1>Tela de teste</h1></MoldeDoPainel>;
 
 describe('MoldeDoPainel', () => {
-  it('aberto: a barra, o menu com as 6 telas e a tela no meio', async () => {
+  it('aberto: a barra, o menu com as 7 telas e a tela no meio', async () => {
     await renderizarNoPainel(tela);
     expect(screen.getByRole('heading', { name: 'Tela de teste' })).toBeInTheDocument();
     const menu = screen.getByRole('navigation', { name: 'Telas do painel' });
     expect(within(menu).getAllByRole('link').map((l) => [l.getAttribute('href'), l.textContent])).toEqual([
       ['/admin', 'ProdutosProdutos'],
       ['/admin/precos', 'PreçosPreços'],
+      ['/admin/clientes', 'ClientesClientes'],
       ['/admin/linhas', 'LinhasLinhas e categorias'],
       ['/admin/cores', 'CoresCores'],
       ['/admin/configuracoes', 'Config.Configurações'],
@@ -138,6 +140,24 @@ describe('MoldeDoPainel', () => {
     });
   });
 
+  it('"Clientes" no menu mostra quantos pedidos de cadastro esperam a loja; sem pedidos (ou sem o banco), nenhum número', async () => {
+    const servidor = await criarServidorDeTeste();
+    await servidor.pedidoDeCadastro(CLIENTE_VALIDO);
+    await servidor.pedidoDeCadastro(outroCliente());
+    vi.stubGlobal('fetch', servidor.buscar);
+    try {
+      await renderizarNoPainel(tela, { servidor });
+      const clientes = within(screen.getByRole('navigation', { name: 'Telas do painel' })).getByRole('link', { name: /^ClientesClientes/ });
+      await waitFor(() => expect(clientes).toHaveTextContent('ClientesClientes2 (2 aguardando aprovação)'));
+      vi.stubGlobal('fetch', (await criarServidorDeTeste(undefined, { DB: undefined })).buscar);
+      await renderizarNoPainel(tela);
+      const semBanco = within(screen.getAllByRole('navigation', { name: 'Telas do painel' })[1]).getByRole('link', { name: /^ClientesClientes/ });
+      await waitFor(() => expect(semBanco).toHaveTextContent(/^ClientesClientes$/));
+    } finally {
+      vi.unstubAllGlobals();
+    }
+  });
+
   it('"Sair" encerra a sessão e leva para a entrada', async () => {
     const servidor = await criarServidorDeTeste();
     // O molde usa o cliente do navegador; aqui o fetch global é o do servidor de teste.
````

- [ ] **Passo 2: rode e veja falhar**

```bash
npx vitest run src/lib/painel/clientes.test.ts src/lib/painel/api-clientes.test.ts src/componentes/painel/TelaDeClientes.test.tsx src/lib/painel/navegacao.test.ts src/componentes/painel/MoldeDoPainel.test.tsx
```

Esperado: `Test Files  5 failed (5)` e `Tests  4 failed | 34 passed (38)`: `clientes.test.ts`, `api-clientes.test.ts` e `TelaDeClientes.test.tsx` não carregam (os módulos ainda não existem), e 4 testes de `navegacao.test.ts` e `MoldeDoPainel.test.tsx` falham (o menu ainda tem 6 telas).

- [ ] **Passo 3: a API no painel, as frases, a tela, o menu e a página**

````diff
diff --git a/src/lib/painel/api.ts b/src/lib/painel/api.ts
index 3121fc9..ad52920 100644
--- a/src/lib/painel/api.ts
+++ b/src/lib/painel/api.ts
@@ -44,48 +44,52 @@ export type ClienteApi = {
   versao(): Promise<VersaoNoAr>;
 };
 
-type Buscar = (entrada: string, init?: RequestInit) => Promise<Response>;
+export type Buscar = (entrada: string, init?: RequestInit) => Promise<Response>;
 
 const MENSAGEM_REDE = 'Sem conexão com o servidor. Confira a internet e tente de novo.';
 const MENSAGEM_RESPOSTA = 'O servidor respondeu algo inesperado. Tente de novo.';
 
-export function criarClienteApi(buscar: Buscar = (entrada, init) => fetch(entrada, init)): ClienteApi {
-  async function pedir(metodo: 'GET' | 'POST', caminho: string, corpo?: unknown): Promise<Response> {
-    const init: RequestInit = { method: metodo, credentials: 'same-origin', cache: 'no-store' };
-    if (corpo !== undefined) {
-      init.headers = { 'content-type': 'application/json' };
-      init.body = JSON.stringify(corpo);
-    }
-    let resposta: Response;
-    try {
-      resposta = await buscar(caminho, init);
-    } catch {
-      throw new ErroDaApi(0, 'rede', MENSAGEM_REDE);
-    }
-    if (resposta.ok) return resposta;
-    let erro: Partial<CorpoErro> = {};
-    try {
-      erro = (await resposta.json()) as Partial<CorpoErro>;
-    } catch {
-      erro = {};
-    }
-    const esperar = Number(resposta.headers.get('retry-after'));
-    throw new ErroDaApi(
-      resposta.status,
-      erro.erro ?? 'resposta',
-      erro.mensagem ?? MENSAGEM_RESPOSTA,
-      Array.isArray(erro.conflitos) ? erro.conflitos : [],
-      Number.isFinite(esperar) && esperar > 0 ? esperar : null,
-    );
+/** Faz o pedido e transforma a recusa num `ErroDaApi` com a mensagem do servidor. A API da tela Clientes também usa. */
+export async function pedirNaApi(buscar: Buscar, metodo: 'GET' | 'POST', caminho: string, corpo?: unknown): Promise<Response> {
+  const init: RequestInit = { method: metodo, credentials: 'same-origin', cache: 'no-store' };
+  if (corpo !== undefined) {
+    init.headers = { 'content-type': 'application/json' };
+    init.body = JSON.stringify(corpo);
+  }
+  let resposta: Response;
+  try {
+    resposta = await buscar(caminho, init);
+  } catch {
+    throw new ErroDaApi(0, 'rede', MENSAGEM_REDE);
   }
+  if (resposta.ok) return resposta;
+  let erro: Partial<CorpoErro> = {};
+  try {
+    erro = (await resposta.json()) as Partial<CorpoErro>;
+  } catch {
+    erro = {};
+  }
+  const esperar = Number(resposta.headers.get('retry-after'));
+  throw new ErroDaApi(
+    resposta.status,
+    erro.erro ?? 'resposta',
+    erro.mensagem ?? MENSAGEM_RESPOSTA,
+    Array.isArray(erro.conflitos) ? erro.conflitos : [],
+    Number.isFinite(esperar) && esperar > 0 ? esperar : null,
+  );
+}
 
-  async function lerJson<T>(resposta: Response): Promise<T> {
-    try {
-      return (await resposta.json()) as T;
-    } catch {
-      throw new ErroDaApi(resposta.status, 'resposta', MENSAGEM_RESPOSTA);
-    }
+export async function lerJsonDaApi<T>(resposta: Response): Promise<T> {
+  try {
+    return (await resposta.json()) as T;
+  } catch {
+    throw new ErroDaApi(resposta.status, 'resposta', MENSAGEM_RESPOSTA);
   }
+}
+
+export function criarClienteApi(buscar: Buscar = (entrada, init) => fetch(entrada, init)): ClienteApi {
+  const pedir = (metodo: 'GET' | 'POST', caminho: string, corpo?: unknown) => pedirNaApi(buscar, metodo, caminho, corpo);
+  const lerJson = lerJsonDaApi;
 
   const sha = async (resposta: Response): Promise<string> => {
     const { sha: valor } = await lerJson<Partial<RespostaSha>>(resposta);
````

`src/lib/painel/api-clientes.ts`:

````ts
import type { ListaDeClientes, PedidoSalvarCliente, RespostaDeCliente } from '../api/tipos';
import type { CategoriaDePreco } from '../precos/categorias';
import { lerJsonDaApi, pedirNaApi, type Buscar } from './api';

/** A API da tela Clientes (spec da fase 8, §7.5): cada ação grava no banco na hora, sem Publicar. */
export type ApiDeClientes = {
  lista(): Promise<ListaDeClientes>;
  salvar(pedido: PedidoSalvarCliente): Promise<RespostaDeCliente>;
  aprovar(id: number, categoria: CategoriaDePreco): Promise<RespostaDeCliente>;
  recusar(id: number): Promise<RespostaDeCliente>;
  bloquear(id: number, bloqueado: boolean): Promise<RespostaDeCliente>;
  excluir(id: number): Promise<void>;
};

export function criarApiDeClientes(buscar: Buscar = (entrada, init) => fetch(entrada, init)): ApiDeClientes {
  const postar = async (acao: string, corpo: unknown) => lerJsonDaApi<RespostaDeCliente>(await pedirNaApi(buscar, 'POST', `/api/clientes/${acao}`, corpo));
  return {
    lista: async () => lerJsonDaApi<ListaDeClientes>(await pedirNaApi(buscar, 'GET', '/api/clientes/lista')),
    salvar: (pedido) => postar('salvar', pedido),
    aprovar: (id, categoria) => postar('aprovar', { id, categoria }),
    recusar: (id) => postar('recusar', { id }),
    bloquear: (id, bloqueado) => postar('bloquear', { id, bloqueado }),
    async excluir(id) {
      await pedirNaApi(buscar, 'POST', '/api/clientes/excluir', { id });
    },
  };
}
````

`src/lib/painel/clientes.ts`:

````ts
import type { ClienteDoPainel } from '../api/tipos';
import type { ResultadoDoEnvio } from '../api/email';
import { normalizar } from '../busca/normalizar';
import { normalizarCnpj } from '../pedido/cnpj';
import { NOME_DA_CATEGORIA, type CategoriaDePreco } from '../precos/categorias';

/** Os pedidos de cadastro esperando a loja, do mais antigo para o mais novo. */
export function pedidosPendentes(clientes: readonly ClienteDoPainel[]): ClienteDoPainel[] {
  return clientes.filter((c) => c.situacao === 'pendente').sort((a, b) => a.id - b.id);
}

/**
 * Os clientes aprovados (ativos e bloqueados), em ordem alfabética, que batem com a busca: por razão social, nome fantasia,
 * e-mail ou CNPJ (com ou sem pontuação), sem ligar para acentos e maiúsculas.
 */
export function clientesDaLista(clientes: readonly ClienteDoPainel[], busca: string): ClienteDoPainel[] {
  const termo = normalizar(busca);
  const cnpj = normalizarCnpj(busca);
  return clientes
    .filter((c) => c.situacao !== 'pendente')
    .filter(({ dados }) => {
      if (!termo) return true;
      const textos = [dados.razaoSocial, dados.nomeFantasia, dados.email].map(normalizar);
      return textos.some((t) => t.includes(termo)) || (cnpj.length >= 2 && dados.cnpj.includes(cnpj));
    })
    .sort((a, b) => a.dados.razaoSocial.localeCompare(b.dados.razaoSocial, 'pt-BR'));
}

/** As razões sociais dos outros clientes com o mesmo CNPJ (spec §7.2: é permitido, mas a loja precisa saber). */
export function cnpjRepetidoEm(cliente: ClienteDoPainel, clientes: readonly ClienteDoPainel[]): string[] {
  return clientes.filter((c) => c.id !== cliente.id && c.dados.cnpj === cliente.dados.cnpj).map((c) => c.dados.razaoSocial);
}

/** O complemento dos avisos das ações que mandam e-mail (spec §7.5: se falhar, a ação vale e a loja avisa pelo WhatsApp). */
export function textoDoEmail(resultado: ResultadoDoEnvio | undefined, email: string, qual: string): string {
  return resultado === 'enviado' ? `O e-mail ${qual} foi enviado para ${email}.` : 'O e-mail não foi enviado; avise o cliente pelo WhatsApp.';
}

const nome = (cliente: ClienteDoPainel) => cliente.dados.razaoSocial;

/** As frases que a tela mostra depois de cada ação. */
export const AVISOS = {
  aprovado: (c: ClienteDoPainel, categoria: CategoriaDePreco, email?: ResultadoDoEnvio) =>
    `${nome(c)} aprovado como ${NOME_DA_CATEGORIA[categoria]}. ${textoDoEmail(email, c.dados.email, 'de aprovação')}`,
  recusado: (c: ClienteDoPainel, email?: ResultadoDoEnvio) => `Pedido de ${nome(c)} recusado e apagado. ${textoDoEmail(email, c.dados.email, 'de recusa')}`,
  cadastrado: (c: ClienteDoPainel, email?: ResultadoDoEnvio) =>
    `${nome(c)} cadastrado como ${NOME_DA_CATEGORIA[c.categoria ?? 'lojista']}. ${textoDoEmail(email, c.dados.email, 'de boas-vindas')}`,
  salvo: (c: ClienteDoPainel) => `Dados de ${nome(c)} salvos.`,
  bloqueado: (c: ClienteDoPainel) => `${nome(c)} bloqueado: não entra mais no site até ser desbloqueado.`,
  desbloqueado: (c: ClienteDoPainel) => `${nome(c)} desbloqueado.`,
  excluido: (c: ClienteDoPainel) => `${nome(c)} excluído.`,
};
````

````diff
diff --git a/src/lib/painel/teste-painel.ts b/src/lib/painel/teste-painel.ts
index 23453b7..2f8a597 100644
--- a/src/lib/painel/teste-painel.ts
+++ b/src/lib/painel/teste-painel.ts
@@ -1,13 +1,17 @@
 import { createHash } from 'node:crypto';
-import type { EstadoApi } from '../api/tipos';
+import type { ClienteDoPainel, EstadoApi } from '../api/tipos';
 import type { ArquivosIniciais } from '../api/teste-github';
+import type { DadosDoCliente } from '../clientes/dados';
 import type { Conteudo } from '../conteudo/esquemas';
 import { conteudoExemplo } from '../conteudo/exemplo';
 import type { Precos } from '../precos/esquema';
+import { prepararBanco } from '../api/banco';
+import { inserirCliente } from '../api/clientes-no-banco';
 import { tratarApi } from '../api/roteador';
 import { criarAmbienteComGithub, ORIGEM_DE_TESTE, SENHA_DE_TESTE } from '../api/teste-api';
 import type { Ambiente } from '../api/ambiente';
 import { criarClienteApi, type ClienteApi } from './api';
+import { criarApiDeClientes, type ApiDeClientes } from './api-clientes';
 import { lerBase, type Base } from './base';
 
 export { SENHA_DE_TESTE };
@@ -19,6 +23,10 @@ export type ServidorDeTeste = AmbienteComGithub & {
   buscar: (entrada: string, init?: RequestInit) => Promise<Response>;
   /** Um cliente da API ligado a `buscar`. */
   api: ClienteApi;
+  /** A API da tela Clientes ligada a `buscar` (o banco é o D1 de mentira do ambiente). */
+  clientes: ApiDeClientes;
+  /** Grava direto no banco um pedido de cadastro pendente, como se tivesse vindo do site (fase 8b2). */
+  pedidoDeCadastro(dados: DadosDoCliente): Promise<ClienteDoPainel>;
   /** O commit que o `/versao.json` mostra (começa igual à cabeça do repositório; os testes o mudam para simular o build). */
   versaoNoAr: { commit: string | null };
   /** O cookie de sessão que o "navegador" guardou, ou `''`. */
@@ -48,6 +56,11 @@ export async function criarServidorDeTeste(arquivos?: ArquivosIniciais, extras:
     ...ambiente,
     buscar,
     api,
+    clientes: criarApiDeClientes(buscar),
+    async pedidoDeCadastro(dados) {
+      await prepararBanco(ambiente.banco);
+      return inserirCliente(ambiente.banco, { dados, situacao: 'pendente', categoria: null, emailConfirmado: true, agora: ambiente.deps.agora() });
+    },
     versaoNoAr,
     cookie: () => cookie,
     entrar: () => api.login(SENHA_DE_TESTE),
````

````diff
diff --git a/src/lib/painel/navegacao.ts b/src/lib/painel/navegacao.ts
index c04ed3c..b1d23f2 100644
--- a/src/lib/painel/navegacao.ts
+++ b/src/lib/painel/navegacao.ts
@@ -6,6 +6,7 @@ export const ROTA_DE_ENTRADA = '/admin/entrar';
 export const TELAS = [
   { href: '/admin', rotulo: 'Produtos', curto: 'Produtos' },
   { href: '/admin/precos', rotulo: 'Preços', curto: 'Preços' },
+  { href: '/admin/clientes', rotulo: 'Clientes', curto: 'Clientes' },
   { href: '/admin/linhas', rotulo: 'Linhas e categorias', curto: 'Linhas' },
   { href: '/admin/cores', rotulo: 'Cores', curto: 'Cores' },
   { href: '/admin/configuracoes', rotulo: 'Configurações', curto: 'Config.' },
````

`src/componentes/painel/PendentesDeClientes.tsx`:

````tsx
'use client';

import { createContext, useContext } from 'react';

/** Quantos pedidos de cadastro esperam a loja (`null` enquanto não se sabe): o menu mostra, e a tela Clientes atualiza. */
export type PendentesDeClientes = { pendentes: number | null; definir: (n: number | null) => void };

export const ContextoDosPendentes = createContext<PendentesDeClientes>({ pendentes: null, definir: () => {} });

export function usePendentes(): PendentesDeClientes {
  return useContext(ContextoDosPendentes);
}
````

`src/componentes/painel/CartaoDePendente.tsx`:

````tsx
import type { ClienteDoPainel } from '@/lib/api/tipos';
import { dadosParaMostrar, enderecoEmLinha } from '@/lib/clientes/dados';
import { CATEGORIAS_DE_PRECO, NOME_DA_CATEGORIA, type CategoriaDePreco } from '@/lib/precos/categorias';
import { dataHoraCurta } from '@/lib/texto/datas';
import { AVISO, BOTAO_PERIGO, BOTAO_PRIMARIO, BOTAO_SECUNDARIO, CARTAO } from './classes';

type Props = {
  cliente: ClienteDoPainel;
  /** As razões sociais dos outros clientes com o mesmo CNPJ. */
  repetido: string[];
  ocupado: boolean;
  aoAprovar: (categoria: CategoriaDePreco) => void;
  aoRecusar: () => void;
  /** Abre a ficha para corrigir os dados antes de aprovar (sem ela, o botão não aparece). */
  aoCorrigir?: () => void;
};

const TERMO = 'font-mono text-[11px] uppercase text-cinza sm:pt-0.5';

/** Um pedido de cadastro esperando a loja (spec da fase 8, §7.5): todos os dados, o aviso de CNPJ repetido e as decisões. */
export function CartaoDePendente({ cliente, repetido, ocupado, aoAprovar, aoRecusar, aoCorrigir }: Props) {
  const d = dadosParaMostrar(cliente.dados);
  const titulo = `pendente-${cliente.id}`;
  return (
    <article aria-labelledby={titulo} className={CARTAO}>
      <h3 id={titulo} className="text-lg font-bold text-marinho [overflow-wrap:anywhere]">
        {d.razaoSocial}
      </h3>
      {d.nomeFantasia && <p className="text-sm">{d.nomeFantasia}</p>}
      <dl className="mt-2 grid gap-x-4 gap-y-1 text-sm sm:grid-cols-[auto_minmax(0,1fr)]">
        <dt className={TERMO}>CNPJ</dt>
        <dd className="font-mono">{d.cnpj}</dd>
        <dt className={TERMO}>Contato</dt>
        <dd>{d.contato}</dd>
        <dt className={TERMO}>E-mail</dt>
        <dd className="[overflow-wrap:anywhere]">{d.email}</dd>
        <dt className={TERMO}>Endereço</dt>
        <dd>{enderecoEmLinha(cliente.dados)}</dd>
        <dt className={TERMO}>Pedido em</dt>
        <dd>{dataHoraCurta(new Date(cliente.criadoEm))}</dd>
      </dl>
      {repetido.length > 0 && <p className={`${AVISO} mt-3`}>CNPJ já cadastrado em {repetido.join(', ')}.</p>}
      <div className="mt-3 flex flex-wrap gap-2">
        {CATEGORIAS_DE_PRECO.map((categoria) => (
          <button key={categoria} type="button" disabled={ocupado} onClick={() => aoAprovar(categoria)} className={BOTAO_PRIMARIO}>
            Aprovar como {NOME_DA_CATEGORIA[categoria]}
          </button>
        ))}
        {aoCorrigir && (
          <button type="button" disabled={ocupado} onClick={aoCorrigir} className={BOTAO_SECUNDARIO}>
            Corrigir dados
          </button>
        )}
        <button type="button" disabled={ocupado} onClick={aoRecusar} className={BOTAO_PERIGO}>
          Recusar…
        </button>
      </div>
    </article>
  );
}
````

`src/componentes/painel/TelaDeClientes.tsx`:

````tsx
'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { DialogoConfirmacao } from '@/componentes/comum/DialogoConfirmacao';
import type { ClienteDoPainel, ListaDeClientes } from '@/lib/api/tipos';
import { ErroDaApi } from '@/lib/painel/api';
import { criarApiDeClientes, type ApiDeClientes } from '@/lib/painel/api-clientes';
import { AVISOS, clientesDaLista, cnpjRepetidoEm, pedidosPendentes } from '@/lib/painel/clientes';
import { NOME_DA_CATEGORIA, type CategoriaDePreco } from '@/lib/precos/categorias';
import { CartaoDePendente } from './CartaoDePendente';
import { AVISO, BOTAO_PRIMARIO, CAMPO, CARTAO, ERRO, ROTULO } from './classes';
import { usePendentes } from './PendentesDeClientes';
import { useCentral } from './ProvedorDoPainel';

type Aviso = { texto: string; erro: boolean };
type Falha = { mensagem: string; configuracao: boolean };

const SEM_BANCO =
  'A lista de clientes ainda não foi ligada: falta o banco de dados na Cloudflare. O passo a passo está no guia de operação, em "Área do cliente".';

/** Uma linha da lista: razão social, nome fantasia, cidade/UF, categoria e, se for o caso, o bloqueio. */
function LinhaDoCliente({ cliente }: { cliente: ClienteDoPainel }) {
  const { dados } = cliente;
  return (
    <span className="block min-w-0">
      <span className="block font-semibold text-marinho [overflow-wrap:anywhere]">{dados.razaoSocial}</span>
      {dados.nomeFantasia && <span className="block text-sm [overflow-wrap:anywhere]">{dados.nomeFantasia}</span>}
      <span className="mt-0.5 block font-mono text-xs uppercase text-cinza">
        {dados.cidade}/{dados.uf} · {cliente.categoria ? NOME_DA_CATEGORIA[cliente.categoria] : ''}
        {cliente.situacao === 'bloqueado' && <strong className="ml-2 border border-erro px-1 text-erro">Bloqueado</strong>}
      </span>
    </span>
  );
}

/** A tela "Clientes" (spec da fase 8, §7.5): os pedidos de cadastro para aprovar ou recusar e a lista dos clientes, com busca. */
export function TelaDeClientes({ api: apiDada }: { api?: ApiDeClientes }) {
  const central = useCentral();
  const { definir: definirPendentes } = usePendentes();
  const [api] = useState(() => apiDada ?? criarApiDeClientes());
  const [lista, setLista] = useState<ListaDeClientes | null>(null);
  const [falha, setFalha] = useState<Falha | null>(null);
  const [busca, setBusca] = useState('');
  const [aviso, setAviso] = useState<Aviso | null>(null);
  const [ocupado, setOcupado] = useState(false);
  const [recusando, setRecusando] = useState<ClienteDoPainel | null>(null);
  const refAviso = useRef<HTMLParagraphElement>(null);

  const carregar = useCallback(async () => {
    setFalha(null);
    try {
      const nova = await api.lista();
      setLista(nova);
      definirPendentes(pedidosPendentes(nova.clientes).length);
    } catch (e) {
      if (e instanceof ErroDaApi && e.sessaoExpirada) return void central?.iniciar();
      const configuracao = e instanceof ErroDaApi && e.codigo === 'configuracao';
      setFalha({ mensagem: e instanceof ErroDaApi ? e.message : 'Não foi possível carregar os clientes. Tente de novo.', configuracao });
    }
  }, [api, central, definirPendentes]);

  useEffect(() => {
    void carregar();
  }, [carregar]);

  // O cartão ou a linha em que a pessoa estava some ou muda: o foco vai para o aviso, que diz o que aconteceu.
  useEffect(() => {
    if (aviso) refAviso.current?.focus();
  }, [aviso]);

  /** Roda uma ação, mostra o aviso dela (ou a recusa do servidor) e recarrega a lista. */
  async function agir(acao: () => Promise<string>) {
    setOcupado(true);
    try {
      setAviso({ texto: await acao(), erro: false });
    } catch (e) {
      if (e instanceof ErroDaApi && e.sessaoExpirada) return void central?.iniciar();
      setAviso({ texto: e instanceof ErroDaApi ? e.message : 'Algo deu errado. Tente de novo.', erro: true });
    } finally {
      setOcupado(false);
    }
    await carregar();
  }

  const aprovar = (cliente: ClienteDoPainel, categoria: CategoriaDePreco) =>
    agir(async () => AVISOS.aprovado(cliente, categoria, (await api.aprovar(cliente.id, categoria)).email));

  function recusar() {
    const alvo = recusando;
    setRecusando(null);
    if (alvo) void agir(async () => AVISOS.recusado(alvo, (await api.recusar(alvo.id)).email));
  }

  const todos = lista?.clientes ?? [];
  const aguardando = pedidosPendentes(todos);
  const daLista = clientesDaLista(todos, busca);
  const aprovados = todos.length - aguardando.length;

  return (
    <div>
      <h1 className="texto-secao text-3xl text-marinho">Clientes</h1>
      <p className="mt-1 text-sm text-cinza">Quem vê os preços no site. O que você faz aqui vale na hora, sem Publicar.</p>

      {lista && !lista.emailLigado && (
        <p role="status" className={`${AVISO} mt-4`}>
          Os e-mails ainda não estão ligados: aprovar, cadastrar e recusar funcionam, mas o cliente não recebe o aviso. Até lá, avise pelo
          WhatsApp.
        </p>
      )}
      {aviso && (
        <p ref={refAviso} tabIndex={-1} role={aviso.erro ? 'alert' : 'status'} className={`${aviso.erro ? ERRO : AVISO} mt-4`}>
          {aviso.texto}
        </p>
      )}
      {falha && (
        <div role="alert" className={`${ERRO} mt-4`}>
          <p>{falha.configuracao ? SEM_BANCO : falha.mensagem}</p>
          {!falha.configuracao && (
            <button type="button" onClick={() => void carregar()} className={`${BOTAO_PRIMARIO} mt-3`}>
              Tentar de novo
            </button>
          )}
        </div>
      )}
      {!falha && lista === null && (
        <p role="status" className="mt-8 text-center font-mono text-sm uppercase text-cinza">
          Carregando os clientes…
        </p>
      )}

      {lista && aguardando.length > 0 && (
        <section aria-labelledby="titulo-pendentes" className="mt-6">
          <h2 id="titulo-pendentes" className="texto-secao text-xl text-marinho">
            Aguardando aprovação ({aguardando.length})
          </h2>
          <ul className="mt-3 grid gap-3">
            {aguardando.map((cliente) => (
              <li key={cliente.id}>
                <CartaoDePendente
                  cliente={cliente}
                  repetido={cnpjRepetidoEm(cliente, todos)}
                  ocupado={ocupado}
                  aoAprovar={(categoria) => void aprovar(cliente, categoria)}
                  aoRecusar={() => setRecusando(cliente)}
                />
              </li>
            ))}
          </ul>
        </section>
      )}

      {lista && (
        <section aria-labelledby="titulo-cadastrados" className="mt-8">
          <h2 id="titulo-cadastrados" className="texto-secao text-xl text-marinho">
            Clientes cadastrados ({aprovados})
          </h2>
          <div className="mt-3 flex flex-wrap items-end gap-3">
            <div className="min-w-0 flex-1 basis-60">
              <label htmlFor="busca-de-clientes" className={ROTULO}>
                Buscar
              </label>
              <input
                id="busca-de-clientes"
                type="search"
                value={busca}
                onChange={(e) => setBusca(e.target.value)}
                placeholder="Nome, e-mail ou CNPJ"
                className={CAMPO}
              />
            </div>
          </div>
          {daLista.length > 0 ? (
            <ul className={`${CARTAO} mt-3`}>
              {daLista.map((cliente) => (
                <li key={cliente.id} className="border-t border-borda py-3 first:border-t-0">
                  <LinhaDoCliente cliente={cliente} />
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-4 text-cinza">{aprovados === 0 ? 'Nenhum cliente cadastrado ainda.' : `Nenhum cliente encontrado para "${busca.trim()}".`}</p>
          )}
        </section>
      )}

      <DialogoConfirmacao
        aberto={recusando !== null}
        titulo={`Recusar o pedido de ${recusando?.dados.razaoSocial ?? 'cadastro'}?`}
        confirmar="Recusar pedido"
        aoConfirmar={recusar}
        aoFechar={() => setRecusando(null)}
      >
        <p>O pedido é apagado, e {recusando?.dados.email} recebe um e-mail dizendo que o cadastro não foi aprovado.</p>
      </DialogoConfirmacao>
    </div>
  );
}
````

````diff
diff --git a/src/componentes/painel/MoldeDoPainel.tsx b/src/componentes/painel/MoldeDoPainel.tsx
index e160143..5adbb4c 100644
--- a/src/componentes/painel/MoldeDoPainel.tsx
+++ b/src/componentes/painel/MoldeDoPainel.tsx
@@ -2,14 +2,17 @@
 
 import Link from 'next/link';
 import { usePathname, useRouter, useSearchParams } from 'next/navigation';
-import { Suspense, useEffect, useState, type ReactNode } from 'react';
+import { Suspense, useEffect, useMemo, useState, type ReactNode } from 'react';
 import { Logo } from '@/componentes/marca/Logo';
 import { criarClienteApi, ErroDaApi } from '@/lib/painel/api';
+import { criarApiDeClientes } from '@/lib/painel/api-clientes';
+import { pedidosPendentes } from '@/lib/painel/clientes';
 import { enderecoDeEntrada, ROTA_DE_ENTRADA, TELAS, telaDoCaminho } from '@/lib/painel/navegacao';
 import { plural } from '@/lib/texto/plural';
 import { AvisosDoRascunho } from './AvisosDoRascunho';
 import { BarraDePublicacao } from './BarraDePublicacao';
 import { BOTAO_PRIMARIO, BOTAO_SECUNDARIO, ERRO } from './classes';
+import { ContextoDosPendentes } from './PendentesDeClientes';
 import { useCentral, usePainel } from './ProvedorDoPainel';
 
 function Carregando({ texto = 'Carregando o painel…' }: { texto?: string }) {
@@ -80,11 +83,29 @@ function Estrutura({ children }: { children: ReactNode }) {
   const tela = telaDoCaminho(caminho);
   /** Por que o "Sair" não saiu (`null` enquanto não falhou). */
   const [falhaAoSair, setFalhaAoSair] = useState<string | null>(null);
+  const [pendentes, setPendentes] = useState<number | null>(null);
+  const contextoDosPendentes = useMemo(() => ({ pendentes, definir: setPendentes }), [pendentes]);
+  const aberto = painel.fase === 'pronto' || painel.fase === 'conteudo-invalido';
 
   useEffect(() => {
     if (painel.fase === 'sem-sessao') router.replace(enderecoDeEntrada(atual));
   }, [painel.fase, atual, router]);
 
+  // "Clientes (N)" no menu: os pedidos de cadastro esperando a loja. Sem o banco ligado, o menu só não mostra o número.
+  useEffect(() => {
+    if (!aberto) return;
+    let ativo = true;
+    criarApiDeClientes()
+      .lista()
+      .then(
+        (lista) => ativo && setPendentes(pedidosPendentes(lista.clientes).length),
+        () => ativo && setPendentes(null),
+      );
+    return () => {
+      ativo = false;
+    };
+  }, [aberto]);
+
   async function sair() {
     setFalhaAoSair(null);
     try {
@@ -138,17 +159,31 @@ function Estrutura({ children }: { children: ReactNode }) {
           aria-label="Telas do painel"
           className="fixed inset-x-0 bottom-0 z-30 border-t-2 border-marinho bg-papel md:sticky md:inset-x-auto md:bottom-auto md:top-16 md:h-fit md:w-52 md:shrink-0 md:border-t-0 md:py-6"
         >
-          {/* No celular, seis telas em 304 px: o rótulo curto usa a Archivo estreita (a mono não cabe em "Histórico"). */}
-          <ul className="grid grid-cols-6 md:grid-cols-1">
+          {/*
+            No celular, sete telas em 304 px (43 px cada): o rótulo curto usa a Archivo bem estreita (62,5%), com 10 px abaixo de
+            360 px de tela. Medido no navegador: "Produtos" e "Histórico" ocupam 39 px; a 75%, com 11 px, ocupavam 50.
+          */}
+          <ul className="grid grid-cols-7 md:grid-cols-1">
             {TELAS.map((t) => (
               <li key={t.href}>
                 <Link
                   href={t.href}
                   aria-current={tela === t.href ? 'page' : undefined}
-                  className="flex min-h-14 items-center justify-center px-0.5 text-center text-[11px] font-bold uppercase text-marinho [font-stretch:75%] md:font-mono md:font-semibold md:[font-stretch:100%] aria-[current=page]:bg-marinho aria-[current=page]:text-white md:min-h-11 md:justify-start md:px-3 md:text-xs md:hover:bg-white md:aria-[current=page]:hover:bg-marinho"
+                  className="relative flex min-h-14 items-center justify-center px-0 text-center text-[10px] font-bold uppercase text-marinho [font-stretch:62.5%] min-[360px]:text-[11px] md:font-mono md:font-semibold md:[font-stretch:100%] aria-[current=page]:bg-marinho aria-[current=page]:text-white md:min-h-11 md:justify-start md:px-3 md:text-xs md:hover:bg-white md:aria-[current=page]:hover:bg-marinho"
                 >
                   <span className="md:hidden">{t.curto}</span>
                   <span className="hidden md:inline">{t.rotulo}</span>
+                  {t.href === '/admin/clientes' && pendentes ? (
+                    <>
+                      <span
+                        aria-hidden="true"
+                        className="absolute right-0.5 top-1 bg-amarelo px-1 font-mono text-[10px] leading-4 text-marinho md:static md:ml-2"
+                      >
+                        {pendentes}
+                      </span>
+                      <span className="sr-only"> ({pendentes} aguardando aprovação)</span>
+                    </>
+                  ) : null}
                 </Link>
               </li>
             ))}
@@ -160,8 +195,8 @@ function Estrutura({ children }: { children: ReactNode }) {
               Não foi possível sair: {falhaAoSair} Enquanto isso, a sessão continua aberta neste navegador.
             </p>
           )}
-          {painel.fase === 'pronto' || painel.fase === 'conteudo-invalido' ? <AvisosDoRascunho /> : null}
-          {conteudo}
+          {aberto ? <AvisosDoRascunho /> : null}
+          <ContextoDosPendentes.Provider value={contextoDosPendentes}>{conteudo}</ContextoDosPendentes.Provider>
         </main>
       </div>
     </div>
````

`src/app/admin/(painel)/clientes/page.tsx`:

````tsx
import type { Metadata } from 'next';
import { TelaDeClientes } from '@/componentes/painel/TelaDeClientes';

export const metadata: Metadata = { title: 'Clientes' };

export default function PaginaDosClientes() {
  return <TelaDeClientes />;
}
````

- [ ] **Passo 4: rode e veja passar**

```bash
npx vitest run src/lib/painel/clientes.test.ts src/lib/painel/api-clientes.test.ts src/componentes/painel/TelaDeClientes.test.tsx src/lib/painel/navegacao.test.ts src/componentes/painel/MoldeDoPainel.test.tsx src/lib/precos/isolamento.test.ts
npx tsc --noEmit
```

Esperado: `Test Files  6 passed (6)` e `Tests  57 passed (57)`; `tsc` sem saída.

- [ ] **Passo 5: commit**

```bash
git add src/lib/painel src/componentes/painel "src/app/admin/(painel)/clientes"
git commit -m "feat: tela Clientes no painel, com os pedidos de cadastro para aprovar ou recusar, a lista com busca e o número de pedidos no menu"
```

---

### Task 7: a ficha do cliente

**Como a ficha abre:** na própria tela, no lugar das listas, com "← Voltar para a lista". Ela abre por "+ Novo cliente", pelo nome na lista (a linha vira botão) e por "Corrigir dados", num pedido pendente.

**O que a ficha tem:**
- os 12 campos (CNPJ e CEP com pontuação);
- a categoria, que não aparece para um pendente. Ao cadastrar, nenhuma categoria vem marcada, e faltar dá "Escolha a categoria.";
- "Acesso ao site", para quem não está pendente: "Bloquear acesso" ou "Desbloquear acesso", e "Excluir cliente…", com confirmação.

**Validação e respostas:**
- A validação é a mesma do servidor, e o foco vai para o primeiro campo errado.
- Uma recusa do servidor, como um e-mail repetido, aparece na ficha, que continua aberta.
- Uma ação que deu certo volta para a lista com a frase do que aconteceu.
- "Voltar" sem mudar nada põe o foco no título da lista.

Os campos usam `autoComplete="off"`: quem preenche é a loja, com os dados de outra empresa.

**Arquivos:**
- Criar: `src/componentes/painel/FichaDoCliente.tsx`
- Modificar: `src/componentes/painel/TelaDeClientes.tsx`
- Testes: criar `src/componentes/painel/FichaDoCliente.test.tsx`; modificar `src/componentes/painel/TelaDeClientes.test.tsx` (a linha da lista ganha o "›" e o texto de lista vazia cresce)

**Interfaces:**
- Consome: `ApiDeClientes`, `AVISOS` e `cnpjRepetidoEm` (Task 6); `CAMPOS_DO_CLIENTE`, `validarDadosDoCliente`, `dadosParaMostrar` e `clienteVazio` (Task 2).
- Produz: `FichaDoCliente({ cliente: ClienteDoPainel | null, todos, api, aoVoltar(aviso: string | null), aoPerderASessao })`.

- [ ] **Passo 1: escreva os testes**

`src/componentes/painel/FichaDoCliente.test.tsx`:

````tsx
// @vitest-environment jsdom
import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { DadosDoCliente } from '@/lib/clientes/dados';
import { CLIENTE_VALIDO, outroCliente } from '@/lib/clientes/teste-clientes';
import { criarServidorDeTeste, type ServidorDeTeste } from '@/lib/painel/teste-painel';
import { TelaDeClientes } from './TelaDeClientes';
import { renderizarNoPainel } from './teste-central';

vi.mock('next/navigation', () => ({ useRouter: () => ({ push: vi.fn() }), usePathname: () => '/admin/clientes' }));

const ROTULOS: Record<keyof DadosDoCliente, string> = {
  razaoSocial: 'Razão social',
  nomeFantasia: 'Nome fantasia (opcional)',
  cnpj: 'CNPJ',
  contato: 'Contato',
  email: 'E-mail',
  cep: 'CEP',
  rua: 'Rua',
  numero: 'Número',
  complemento: 'Complemento (opcional)',
  bairro: 'Bairro',
  cidade: 'Cidade',
  uf: 'UF',
};

function preencher(dados: DadosDoCliente) {
  for (const [campo, rotulo] of Object.entries(ROTULOS)) fireEvent.change(screen.getByLabelText(rotulo), { target: { value: dados[campo as keyof DadosDoCliente] } });
}

async function abrir(servidor?: ServidorDeTeste) {
  const s = servidor ?? (await criarServidorDeTeste());
  await renderizarNoPainel(<TelaDeClientes api={s.clientes} />, { servidor: s });
  // A primeira lista abre o banco de mentira: com a suíte inteira rodando, passa de 1 segundo.
  await screen.findByRole('heading', { name: /Clientes cadastrados/ }, { timeout: 10_000 });
  return s;
}

const lista = () => screen.getByRole('region', { name: /Clientes cadastrados/ });

describe('ficha do cliente', () => {
  afterEach(() => vi.restoreAllMocks());

  it('"+ Novo cliente": sem preencher, aponta os campos obrigatórios e a categoria, e o foco vai para o primeiro', async () => {
    await abrir();
    fireEvent.click(screen.getByRole('button', { name: '+ Novo cliente' }));
    expect(screen.getByRole('heading', { name: 'Novo cliente', level: 2 })).toHaveFocus();
    fireEvent.click(screen.getByRole('button', { name: 'Cadastrar cliente' }));
    expect(screen.getByLabelText('Razão social')).toHaveFocus();
    expect(screen.getByLabelText('Razão social')).toHaveAccessibleDescription('Informe a razão social.');
    expect(screen.getByLabelText('UF')).toHaveAttribute('aria-invalid', 'true');
    expect(screen.getByText('Escolha a categoria.')).toBeInTheDocument();
    preencher(CLIENTE_VALIDO);
    fireEvent.click(screen.getByRole('button', { name: 'Cadastrar cliente' }));
    expect(screen.getByRole('radio', { name: 'Lojista' })).toHaveFocus();
  });

  it('cadastra como Atacado, volta para a lista com o aviso do e-mail de boas-vindas', async () => {
    const servidor = await abrir();
    fireEvent.click(screen.getByRole('button', { name: '+ Novo cliente' }));
    preencher(CLIENTE_VALIDO);
    fireEvent.click(screen.getByRole('radio', { name: 'Atacado' }));
    fireEvent.click(screen.getByRole('button', { name: 'Cadastrar cliente' }));
    expect(await screen.findByText(/cadastrado como Atacado/)).toHaveTextContent(
      'Agropecuária Boa Vista Ltda cadastrado como Atacado. O e-mail de boas-vindas foi enviado para compras@boavista.com.br.',
    );
    await waitFor(() => expect(within(lista()).getByRole('button', { name: /Agropecuária Boa Vista Ltda/ })).toBeInTheDocument());
    expect(servidor.resend.enviados().map((e) => e.to[0])).toEqual(['compras@boavista.com.br']);
  });

  it('e-mail repetido: a recusa aparece na ficha, que continua aberta com o que foi digitado', async () => {
    const servidor = await criarServidorDeTeste();
    await servidor.entrar();
    await servidor.clientes.salvar({ dados: CLIENTE_VALIDO, categoria: 'lojista' });
    await abrir(servidor);
    fireEvent.click(screen.getByRole('button', { name: '+ Novo cliente' }));
    preencher(outroCliente({ email: 'compras@boavista.com.br' }));
    fireEvent.click(screen.getByRole('radio', { name: 'Lojista' }));
    fireEvent.click(screen.getByRole('button', { name: 'Cadastrar cliente' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Já existe um cliente com este e-mail: Agropecuária Boa Vista Ltda.');
    expect(screen.getByLabelText('Razão social')).toHaveValue('Pet Shop Exemplo Ltda');
  });

  it('abre a ficha pela lista com os dados formatados; alterar o contato e a categoria salva na hora', async () => {
    const servidor = await criarServidorDeTeste();
    await servidor.entrar();
    await servidor.clientes.salvar({ dados: CLIENTE_VALIDO, categoria: 'lojista' });
    await abrir(servidor);
    fireEvent.click(within(lista()).getByRole('button', { name: /Agropecuária Boa Vista Ltda/ }));
    expect(screen.getByRole('heading', { name: 'Agropecuária Boa Vista Ltda', level: 2 })).toHaveFocus();
    expect(screen.getByLabelText('CNPJ')).toHaveValue('11.222.333/0001-81');
    expect(screen.getByLabelText('CEP')).toHaveValue('89665-000');
    expect(screen.getByRole('radio', { name: 'Lojista' })).toBeChecked();
    expect(screen.getByText(/Ainda não confirmado/)).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText('Contato'), { target: { value: 'Ana Lima' } });
    fireEvent.click(screen.getByRole('radio', { name: 'Atacado' }));
    fireEvent.click(screen.getByRole('button', { name: 'Salvar alterações' }));
    expect(await screen.findByText('Dados de Agropecuária Boa Vista Ltda salvos.')).toBeInTheDocument();
    const [salvo] = (await servidor.clientes.lista()).clientes;
    expect([salvo.dados.contato, salvo.categoria]).toEqual(['Ana Lima', 'atacado']);
    expect(servidor.resend.enviados()).toHaveLength(1);
  });

  it('bloquear e desbloquear pela ficha; a lista marca o bloqueado', async () => {
    const servidor = await criarServidorDeTeste();
    await servidor.entrar();
    await servidor.clientes.salvar({ dados: CLIENTE_VALIDO, categoria: 'lojista' });
    await abrir(servidor);
    fireEvent.click(within(lista()).getByRole('button', { name: /Agropecuária/ }));
    fireEvent.click(screen.getByRole('button', { name: 'Bloquear acesso' }));
    expect(await screen.findByText('Agropecuária Boa Vista Ltda bloqueado: não entra mais no site até ser desbloqueado.')).toBeInTheDocument();
    await waitFor(() => expect(within(lista()).getByText('Bloqueado')).toBeInTheDocument());
    fireEvent.click(within(lista()).getByRole('button', { name: /Agropecuária/ }));
    expect(screen.getByText('Bloqueado: não entra no site')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Desbloquear acesso' }));
    expect(await screen.findByText('Agropecuária Boa Vista Ltda desbloqueado.')).toBeInTheDocument();
  });

  it('"Excluir cliente…" pede confirmação e apaga na hora', async () => {
    const servidor = await criarServidorDeTeste();
    await servidor.entrar();
    await servidor.clientes.salvar({ dados: CLIENTE_VALIDO, categoria: 'lojista' });
    await abrir(servidor);
    fireEvent.click(within(lista()).getByRole('button', { name: /Agropecuária/ }));
    fireEvent.click(screen.getByRole('button', { name: 'Excluir cliente…' }));
    const dialogo = screen.getByRole('dialog', { name: 'Excluir Agropecuária Boa Vista Ltda?' });
    fireEvent.click(within(dialogo).getByRole('button', { name: 'Excluir cliente' }));
    expect(await screen.findByText('Agropecuária Boa Vista Ltda excluído.')).toBeInTheDocument();
    expect((await servidor.clientes.lista()).clientes).toEqual([]);
  });

  it('"Corrigir dados" de um pedido pendente: sem categoria e sem bloqueio; salvar mantém o pedido pendente', async () => {
    const servidor = await criarServidorDeTeste();
    await servidor.pedidoDeCadastro(outroCliente());
    await abrir(servidor);
    fireEvent.click(screen.getByRole('button', { name: 'Corrigir dados' }));
    expect(screen.queryByRole('radio')).toBeNull();
    expect(screen.queryByRole('button', { name: 'Bloquear acesso' })).toBeNull();
    fireEvent.change(screen.getByLabelText('Número'), { target: { value: '12' } });
    fireEvent.click(screen.getByRole('button', { name: 'Salvar correções' }));
    expect(await screen.findByText('Dados de Pet Shop Exemplo Ltda salvos.')).toBeInTheDocument();
    expect(await screen.findByRole('region', { name: 'Aguardando aprovação (1)' })).toBeInTheDocument();
    const [pedido] = (await servidor.clientes.lista()).clientes;
    expect([pedido.situacao, pedido.dados.numero]).toEqual(['pendente', '12']);
  });

  it('"← Voltar para a lista" não salva nada e põe o foco no título da lista', async () => {
    const servidor = await abrir();
    fireEvent.click(screen.getByRole('button', { name: '+ Novo cliente' }));
    fireEvent.change(screen.getByLabelText('Razão social'), { target: { value: 'Rascunho' } });
    fireEvent.click(screen.getByRole('button', { name: '← Voltar para a lista' }));
    await waitFor(() => expect(screen.getByRole('heading', { name: 'Clientes cadastrados (0)' })).toHaveFocus());
    expect((await servidor.clientes.lista()).clientes).toEqual([]);
  });
});
````

````diff
diff --git a/src/componentes/painel/TelaDeClientes.test.tsx b/src/componentes/painel/TelaDeClientes.test.tsx
index d59e1be..d9752b9 100644
--- a/src/componentes/painel/TelaDeClientes.test.tsx
+++ b/src/componentes/painel/TelaDeClientes.test.tsx
@@ -34,7 +34,7 @@ describe('TelaDeClientes', () => {
   it('sem clientes: diz que não há ninguém e não mostra a seção de pedidos', async () => {
     await abrir();
     expect(screen.getByRole('heading', { name: 'Clientes', level: 1 })).toBeInTheDocument();
-    expect(screen.getByText('Nenhum cliente cadastrado ainda.')).toBeInTheDocument();
+    expect(screen.getByText(/^Nenhum cliente cadastrado ainda\. Use "\+ Novo cliente" para cadastrar quem já compra/)).toBeInTheDocument();
     expect(screen.queryByRole('region', { name: /Aguardando aprovação/ })).toBeNull();
   });
 
@@ -49,8 +49,8 @@ describe('TelaDeClientes', () => {
     expect(within(cartao).getByText('CNPJ já cadastrado em Agropecuária Boa Vista Ltda.')).toBeInTheDocument();
     const lista = screen.getByRole('region', { name: 'Clientes cadastrados (2)' });
     expect(within(lista).getAllByRole('listitem').map((l) => l.textContent)).toEqual([
-      'Açougue CentralChapecó/SC · Atacado',
-      'Agropecuária Boa Vista LtdaBoa Vista AgroCapinzal/SC · Lojista',
+      'Açougue CentralChapecó/SC · Atacado›',
+      'Agropecuária Boa Vista LtdaBoa Vista AgroCapinzal/SC · Lojista›',
     ]);
   });
 
@@ -87,7 +87,7 @@ describe('TelaDeClientes', () => {
     await abrir(servidor);
     const lista = screen.getByRole('region', { name: 'Clientes cadastrados (2)' });
     fireEvent.change(screen.getByLabelText('Buscar'), { target: { value: 'acougue' } });
-    expect(within(lista).getAllByRole('listitem').map((l) => l.textContent)).toEqual(['Açougue CentralChapecó/SC · Atacado']);
+    expect(within(lista).getAllByRole('listitem').map((l) => l.textContent)).toEqual(['Açougue CentralChapecó/SC · Atacado›']);
     fireEvent.change(screen.getByLabelText('Buscar'), { target: { value: '11222333' } });
     expect(within(lista).getAllByRole('listitem')).toHaveLength(1);
     fireEvent.change(screen.getByLabelText('Buscar'), { target: { value: 'ninguém' } });
````

- [ ] **Passo 2: rode e veja falhar**

```bash
npx vitest run src/componentes/painel/FichaDoCliente.test.tsx src/componentes/painel/TelaDeClientes.test.tsx
```

Esperado: `Test Files  2 failed (2)` e `Tests  11 failed | 6 passed (17)`: os 8 da ficha (a tela ainda não tem "+ Novo cliente" nem a ficha) e 3 de `TelaDeClientes.test.tsx` (a linha ainda não tem o "›" e o texto de lista vazia é o curto).

- [ ] **Passo 3: a ficha e a tela que a abre**

`src/componentes/painel/FichaDoCliente.tsx`:

````tsx
'use client';

import { useEffect, useRef, useState, type FormEvent } from 'react';
import { DialogoConfirmacao } from '@/componentes/comum/DialogoConfirmacao';
import type { ClienteDoPainel } from '@/lib/api/tipos';
import { CAMPOS_DO_CLIENTE, clienteVazio, dadosParaMostrar, validarDadosDoCliente, type CampoDoCliente, type DadosDoCliente } from '@/lib/clientes/dados';
import { ErroDaApi } from '@/lib/painel/api';
import type { ApiDeClientes } from '@/lib/painel/api-clientes';
import { AVISOS, cnpjRepetidoEm } from '@/lib/painel/clientes';
import { UFS } from '@/lib/pedido/lojista';
import { CATEGORIAS_DE_PRECO, NOME_DA_CATEGORIA, type CategoriaDePreco } from '@/lib/precos/categorias';
import { dataHoraCurta } from '@/lib/texto/datas';
import { AVISO, BOTAO_PERIGO, BOTAO_PRIMARIO, BOTAO_SECUNDARIO, CAMPO, CARTAO, ERRO, ROTULO } from './classes';

type Props = {
  /** `null` cadastra um cliente novo. */
  cliente: ClienteDoPainel | null;
  /** Todos os clientes, para o aviso de CNPJ repetido. */
  todos: readonly ClienteDoPainel[];
  api: ApiDeClientes;
  /** Volta para a lista, com a frase do que aconteceu (ou `null` em "Voltar"). */
  aoVoltar: (aviso: string | null) => void;
  aoPerderASessao: () => void;
};

/** A largura de cada campo na grade de 6 colunas do computador (no celular, um embaixo do outro). */
const LARGURA: Record<CampoDoCliente, string> = {
  razaoSocial: 'sm:col-span-3',
  nomeFantasia: 'sm:col-span-3',
  cnpj: 'sm:col-span-2',
  contato: 'sm:col-span-2',
  email: 'sm:col-span-2',
  cep: 'sm:col-span-2',
  rua: 'sm:col-span-3',
  numero: 'sm:col-span-1',
  complemento: 'sm:col-span-3',
  bairro: 'sm:col-span-3',
  cidade: 'sm:col-span-4',
  uf: 'sm:col-span-2',
};

const SITUACAO = { pendente: 'Pedido de cadastro, aguardando aprovação', ativo: 'Ativo', bloqueado: 'Bloqueado: não entra no site' };

/** A ficha do cliente (spec da fase 8, §7.5): todos os dados, a categoria, o bloqueio e a exclusão. Cadastra também um cliente novo. */
export function FichaDoCliente({ cliente, todos, api, aoVoltar, aoPerderASessao }: Props) {
  const novo = cliente === null;
  const pendente = cliente?.situacao === 'pendente';
  const [dados, setDados] = useState<DadosDoCliente>(() => (cliente ? dadosParaMostrar(cliente.dados) : clienteVazio()));
  const [categoria, setCategoria] = useState<CategoriaDePreco | null>(cliente?.categoria ?? null);
  const [tentou, setTentou] = useState(false);
  const [recusa, setRecusa] = useState<string | null>(null);
  const [ocupado, setOcupado] = useState(false);
  const [excluindo, setExcluindo] = useState(false);
  const titulo = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    titulo.current?.focus();
  }, []);

  const erros = tentou ? validarDadosDoCliente(dados) : {};
  const faltaCategoria = tentou && !pendente && categoria === null;
  const repetido = cliente ? cnpjRepetidoEm(cliente, todos) : [];

  /** Roda a ação e volta para a lista; uma recusa do servidor fica na ficha, para a pessoa corrigir. */
  async function executar(acao: () => Promise<string>) {
    setOcupado(true);
    setRecusa(null);
    try {
      aoVoltar(await acao());
    } catch (e) {
      if (e instanceof ErroDaApi && e.sessaoExpirada) return aoPerderASessao();
      setRecusa(e instanceof ErroDaApi ? e.message : 'Algo deu errado. Tente de novo.');
    } finally {
      setOcupado(false);
    }
  }

  function salvar(e: FormEvent) {
    e.preventDefault();
    setTentou(true);
    const encontrados = validarDadosDoCliente(dados);
    const primeiro = CAMPOS_DO_CLIENTE.find(({ campo }) => encontrados[campo]);
    if (primeiro) return document.getElementById(`cliente-${primeiro.campo}`)?.focus();
    if (!pendente && categoria === null) return document.getElementById(`cliente-categoria-${CATEGORIAS_DE_PRECO[0]}`)?.focus();
    void executar(async () => {
      const r = await api.salvar({ ...(cliente ? { id: cliente.id } : {}), dados, categoria: pendente ? null : categoria });
      return novo ? AVISOS.cadastrado(r.cliente!, r.email) : AVISOS.salvo(r.cliente!);
    });
  }

  function campo(campo: CampoDoCliente, valor: string) {
    setDados((atual) => ({ ...atual, [campo]: valor }));
  }

  return (
    <section aria-labelledby="titulo-da-ficha" className="mt-6">
      <button type="button" onClick={() => aoVoltar(null)} className="min-h-11 font-mono text-xs uppercase text-marinho underline">
        ← Voltar para a lista
      </button>
      <h2 id="titulo-da-ficha" ref={titulo} tabIndex={-1} className="texto-secao mt-2 text-2xl text-marinho [overflow-wrap:anywhere]">
        {novo ? 'Novo cliente' : cliente.dados.razaoSocial}
      </h2>
      {novo ? (
        <p className="mt-1 text-sm text-cinza">Quem você cadastra aqui já entra aprovado e recebe um e-mail de boas-vindas: no site, ele entra só com o e-mail.</p>
      ) : (
        <dl className="mt-2 grid gap-x-4 gap-y-1 text-sm sm:grid-cols-[auto_minmax(0,1fr)]">
          <dt className={ROTULO}>Situação</dt>
          <dd>{SITUACAO[cliente.situacao]}</dd>
          <dt className={ROTULO}>{pendente ? 'Pedido em' : 'Cadastrado em'}</dt>
          <dd>{dataHoraCurta(new Date(cliente.criadoEm))}</dd>
          {!cliente.emailConfirmado && (
            <>
              <dt className={ROTULO}>E-mail</dt>
              <dd>Ainda não confirmado: fica confirmado no primeiro código que o cliente usar.</dd>
            </>
          )}
        </dl>
      )}
      {repetido.length > 0 && <p className={`${AVISO} mt-3`}>CNPJ já cadastrado em {repetido.join(', ')}.</p>}

      <form noValidate onSubmit={salvar} className={`${CARTAO} mt-4`}>
        <div className="grid gap-4 sm:grid-cols-6">
          {CAMPOS_DO_CLIENTE.map(({ campo: nome, rotulo, obrigatorio, maximo, exemplo, inputMode }) => {
            const erro = erros[nome];
            const comum = {
              id: `cliente-${nome}`,
              name: nome,
              value: dados[nome],
              'aria-invalid': erro ? true : undefined,
              'aria-describedby': erro ? `cliente-${nome}-erro` : undefined,
              className: `${CAMPO} ${nome === 'cnpj' ? 'font-mono' : ''}`,
            };
            return (
              <div key={nome} className={`min-w-0 ${LARGURA[nome]}`}>
                <label htmlFor={`cliente-${nome}`} className={ROTULO}>
                  {rotulo}
                  {obrigatorio ? '' : ' (opcional)'}
                </label>
                {nome === 'uf' ? (
                  <select {...comum} onChange={(e) => campo(nome, e.target.value)}>
                    <option value="">—</option>
                    {UFS.map((uf) => (
                      <option key={uf} value={uf}>
                        {uf}
                      </option>
                    ))}
                  </select>
                ) : (
                  <input
                    {...comum}
                    type={nome === 'email' ? 'email' : 'text'}
                    inputMode={inputMode}
                    maxLength={maximo}
                    placeholder={exemplo}
                    // Quem preenche é a loja, com os dados de outra empresa: o navegador não deve sugerir os da própria loja.
                    autoComplete="off"
                    autoCapitalize={nome === 'cnpj' ? 'characters' : undefined}
                    spellCheck={nome === 'email' || nome === 'cnpj' ? false : undefined}
                    onChange={(e) => campo(nome, e.target.value)}
                  />
                )}
                {erro && (
                  <p id={`cliente-${nome}-erro`} className="mt-1 text-sm text-erro">
                    {erro}
                  </p>
                )}
              </div>
            );
          })}
        </div>

        {!pendente && (
          <fieldset className="mt-5" aria-describedby={faltaCategoria ? 'cliente-categoria-erro' : 'cliente-categoria-dica'}>
            <legend className={ROTULO}>Categoria de preço</legend>
            <div className="mt-1 flex flex-wrap gap-x-6">
              {CATEGORIAS_DE_PRECO.map((opcao) => (
                <label key={opcao} className="flex min-h-11 items-center gap-2 font-semibold">
                  <input
                    type="radio"
                    id={`cliente-categoria-${opcao}`}
                    name="categoria"
                    checked={categoria === opcao}
                    onChange={() => setCategoria(opcao)}
                    className="size-5 accent-marinho"
                  />
                  {NOME_DA_CATEGORIA[opcao]}
                </label>
              ))}
            </div>
            {faltaCategoria ? (
              <p id="cliente-categoria-erro" className="text-sm text-erro">
                Escolha a categoria.
              </p>
            ) : (
              <p id="cliente-categoria-dica" className="text-xs text-cinza">
                O cliente vê só os preços da categoria dele, sem saber que existem outras.
              </p>
            )}
          </fieldset>
        )}

        {recusa && (
          <p role="alert" className={`${ERRO} mt-4`}>
            {recusa}
          </p>
        )}
        <div className="mt-5 flex flex-wrap gap-2">
          <button type="submit" disabled={ocupado} className={BOTAO_PRIMARIO}>
            {novo ? 'Cadastrar cliente' : pendente ? 'Salvar correções' : 'Salvar alterações'}
          </button>
          <button type="button" disabled={ocupado} onClick={() => aoVoltar(null)} className={BOTAO_SECUNDARIO}>
            Cancelar
          </button>
        </div>
      </form>

      {cliente && !pendente && (
        <section aria-labelledby="titulo-do-acesso" className={`${CARTAO} mt-6`}>
          <h3 id="titulo-do-acesso" className="texto-secao text-lg text-marinho">
            Acesso ao site
          </h3>
          {cliente.situacao === 'ativo' ? (
            <>
              <p className="mt-1 text-sm">Bloquear impede o cliente de entrar e encerra na hora as sessões abertas. Os dados continuam guardados.</p>
              <button
                type="button"
                disabled={ocupado}
                onClick={() => void executar(async () => AVISOS.bloqueado((await api.bloquear(cliente.id, true)).cliente!))}
                className={`${BOTAO_SECUNDARIO} mt-3`}
              >
                Bloquear acesso
              </button>
            </>
          ) : (
            <>
              <p className="mt-1 text-sm">O cliente está bloqueado e não entra no site.</p>
              <button
                type="button"
                disabled={ocupado}
                onClick={() => void executar(async () => AVISOS.desbloqueado((await api.bloquear(cliente.id, false)).cliente!))}
                className={`${BOTAO_SECUNDARIO} mt-3`}
              >
                Desbloquear acesso
              </button>
            </>
          )}
          <p className="mt-5 text-sm">Excluir apaga o cadastro na hora, sem como desfazer.</p>
          <button type="button" disabled={ocupado} onClick={() => setExcluindo(true)} className={`${BOTAO_PERIGO} mt-3`}>
            Excluir cliente…
          </button>
        </section>
      )}

      {cliente && (
        <DialogoConfirmacao
          aberto={excluindo}
          titulo={`Excluir ${cliente.dados.razaoSocial}?`}
          confirmar="Excluir cliente"
          aoConfirmar={() => {
            setExcluindo(false);
            void executar(async () => {
              await api.excluir(cliente.id);
              return AVISOS.excluido(cliente);
            });
          }}
          aoFechar={() => setExcluindo(false)}
        >
          <p>O cadastro é apagado na hora e não dá para desfazer. Para voltar a ver os preços, o cliente precisa ser cadastrado de novo.</p>
        </DialogoConfirmacao>
      )}
    </section>
  );
}
````

````diff
diff --git a/src/componentes/painel/TelaDeClientes.tsx b/src/componentes/painel/TelaDeClientes.tsx
index b7c52a2..d3f721c 100644
--- a/src/componentes/painel/TelaDeClientes.tsx
+++ b/src/componentes/painel/TelaDeClientes.tsx
@@ -8,6 +8,7 @@ import { criarApiDeClientes, type ApiDeClientes } from '@/lib/painel/api-cliente
 import { AVISOS, clientesDaLista, cnpjRepetidoEm, pedidosPendentes } from '@/lib/painel/clientes';
 import { NOME_DA_CATEGORIA, type CategoriaDePreco } from '@/lib/precos/categorias';
 import { CartaoDePendente } from './CartaoDePendente';
+import { FichaDoCliente } from './FichaDoCliente';
 import { AVISO, BOTAO_PRIMARIO, CAMPO, CARTAO, ERRO, ROTULO } from './classes';
 import { usePendentes } from './PendentesDeClientes';
 import { useCentral } from './ProvedorDoPainel';
@@ -44,7 +45,11 @@ export function TelaDeClientes({ api: apiDada }: { api?: ApiDeClientes }) {
   const [aviso, setAviso] = useState<Aviso | null>(null);
   const [ocupado, setOcupado] = useState(false);
   const [recusando, setRecusando] = useState<ClienteDoPainel | null>(null);
+  /** A ficha aberta: `{ cliente: null }` cadastra um novo. */
+  const [ficha, setFicha] = useState<{ cliente: ClienteDoPainel | null } | null>(null);
   const refAviso = useRef<HTMLParagraphElement>(null);
+  const refDaLista = useRef<HTMLHeadingElement>(null);
+  const voltouSemAviso = useRef(false);
 
   const carregar = useCallback(async () => {
     setFalha(null);
@@ -68,6 +73,28 @@ export function TelaDeClientes({ api: apiDada }: { api?: ApiDeClientes }) {
     if (aviso) refAviso.current?.focus();
   }, [aviso]);
 
+  // "Voltar para a lista" sem mudar nada: o foco vai para o título da lista, e não para o começo da página.
+  useEffect(() => {
+    if (ficha === null && voltouSemAviso.current) {
+      voltouSemAviso.current = false;
+      refDaLista.current?.focus();
+    }
+  }, [ficha]);
+
+  function abrirFicha(cliente: ClienteDoPainel | null) {
+    setAviso(null);
+    setFicha({ cliente });
+  }
+
+  function voltarDaFicha(texto: string | null) {
+    voltouSemAviso.current = texto === null;
+    setFicha(null);
+    if (texto) {
+      setAviso({ texto, erro: false });
+      void carregar();
+    }
+  }
+
   /** Roda uma ação, mostra o aviso dela (ou a recusa do servidor) e recarrega a lista. */
   async function agir(acao: () => Promise<string>) {
     setOcupado(true);
@@ -128,7 +155,18 @@ export function TelaDeClientes({ api: apiDada }: { api?: ApiDeClientes }) {
         </p>
       )}
 
-      {lista && aguardando.length > 0 && (
+      {lista && ficha && (
+        <FichaDoCliente
+          key={ficha.cliente?.id ?? 'novo'}
+          cliente={ficha.cliente}
+          todos={todos}
+          api={api}
+          aoVoltar={voltarDaFicha}
+          aoPerderASessao={() => void central?.iniciar()}
+        />
+      )}
+
+      {lista && !ficha && aguardando.length > 0 && (
         <section aria-labelledby="titulo-pendentes" className="mt-6">
           <h2 id="titulo-pendentes" className="texto-secao text-xl text-marinho">
             Aguardando aprovação ({aguardando.length})
@@ -142,6 +180,7 @@ export function TelaDeClientes({ api: apiDada }: { api?: ApiDeClientes }) {
                   ocupado={ocupado}
                   aoAprovar={(categoria) => void aprovar(cliente, categoria)}
                   aoRecusar={() => setRecusando(cliente)}
+                  aoCorrigir={() => abrirFicha(cliente)}
                 />
               </li>
             ))}
@@ -149,9 +188,9 @@ export function TelaDeClientes({ api: apiDada }: { api?: ApiDeClientes }) {
         </section>
       )}
 
-      {lista && (
+      {lista && !ficha && (
         <section aria-labelledby="titulo-cadastrados" className="mt-8">
-          <h2 id="titulo-cadastrados" className="texto-secao text-xl text-marinho">
+          <h2 id="titulo-cadastrados" ref={refDaLista} tabIndex={-1} className="texto-secao text-xl text-marinho">
             Clientes cadastrados ({aprovados})
           </h2>
           <div className="mt-3 flex flex-wrap items-end gap-3">
@@ -168,17 +207,29 @@ export function TelaDeClientes({ api: apiDada }: { api?: ApiDeClientes }) {
                 className={CAMPO}
               />
             </div>
+            <button type="button" onClick={() => abrirFicha(null)} className={BOTAO_PRIMARIO}>
+              + Novo cliente
+            </button>
           </div>
           {daLista.length > 0 ? (
             <ul className={`${CARTAO} mt-3`}>
               {daLista.map((cliente) => (
-                <li key={cliente.id} className="border-t border-borda py-3 first:border-t-0">
-                  <LinhaDoCliente cliente={cliente} />
+                <li key={cliente.id} className="border-t border-borda first:border-t-0">
+                  <button type="button" onClick={() => abrirFicha(cliente)} className="flex min-h-11 w-full items-center gap-3 py-3 text-left hover:bg-white">
+                    <LinhaDoCliente cliente={cliente} />
+                    <span aria-hidden="true" className="ml-auto pr-1 text-xl text-marinho">
+                      ›
+                    </span>
+                  </button>
                 </li>
               ))}
             </ul>
           ) : (
-            <p className="mt-4 text-cinza">{aprovados === 0 ? 'Nenhum cliente cadastrado ainda.' : `Nenhum cliente encontrado para "${busca.trim()}".`}</p>
+            <p className="mt-4 text-cinza">
+              {aprovados === 0
+                ? 'Nenhum cliente cadastrado ainda. Use "+ Novo cliente" para cadastrar quem já compra: ele entra no site só com o e-mail.'
+                : `Nenhum cliente encontrado para "${busca.trim()}".`}
+            </p>
           )}
         </section>
       )}
````

- [ ] **Passo 4: rode e veja passar**

```bash
npx vitest run src/componentes/painel/FichaDoCliente.test.tsx src/componentes/painel/TelaDeClientes.test.tsx
npx tsc --noEmit
```

Esperado: `Test Files  2 passed (2)` e `Tests  17 passed (17)`; `tsc` sem saída.

- [ ] **Passo 5: commit**

```bash
git add src/componentes/painel
git commit -m "feat: ficha do cliente no painel: cadastrar quem já compra, corrigir dados, mudar a categoria, bloquear e excluir"
```

---

### Task 8: de ponta a ponta, o guia, a operação e a conferência no ar

**Os testes de ponta a ponta:**
- **`e2e/painel/telas/clientes.spec.ts`, novo e em série, no servidor das telas:**
  - um pedido de cadastro aparece no menu e na tela;
  - "Aprovar como Lojista" manda o e-mail com o link para entrar (lido em `/__teste/emails`);
  - "cadastrar, mudar a categoria, bloquear e excluir" vale sem Publicar;
  - o axe passa no cartão e na ficha com erros.
- **`layout.spec.ts`** passa a cobrir `/admin/clientes` (axe e 304 px). Ele também mede os 7 rótulos do menu de baixo em 304, 320, 360 e 390 px.

**A conferência no ar:** o `npm run conferir` ganha a 14ª conferência, "API da tela Clientes": `/api/clientes/lista` dá 401 sem a sessão do painel.

**Os documentos:**
- **`docs/guia-do-painel.md`** ganha a seção 16, "Clientes", com duas capturas novas. As capturas com o menu mudam, porque ele ganhou "Clientes".
- **`docs/operacao.md`** ganha:
  - a seção 11, "Área do cliente", com o passo a passo do D1 (11.1) e do Resend (11.2);
  - duas linhas nos limites e três nos problemas comuns;
  - "14 de 14".

**Arquivos:**
- Criar: `e2e/painel/telas/clientes.spec.ts`; as capturas `docs/guia-do-painel/18-clientes.png` e `19-ficha-do-cliente.png`
- Modificar:
  - `e2e/painel/telas/layout.spec.ts`;
  - `scripts/conferir/conferir.ts` e `scripts/conferir/conferir.test.ts`;
  - `scripts/guia/capturar.ts`;
  - `docs/guia-do-painel.md`, `docs/operacao.md` e `README.md`;
  - as capturas que mudarem.

**Interfaces:**
- Consome: `/__teste/cliente-pendente` e `/__teste/emails` (Task 5); as telas das Tasks 6 e 7.
- Produz: nada que outra tarefa use.

- [ ] **Passo 1: escreva o teste da conferência**

````diff
diff --git a/scripts/conferir/conferir.test.ts b/scripts/conferir/conferir.test.ts
index 0d77a03..b21732b 100644
--- a/scripts/conferir/conferir.test.ts
+++ b/scripts/conferir/conferir.test.ts
@@ -27,6 +27,7 @@ function siteCerto(): Record<string, Resposta> {
     'GET /robots.txt': { cabecalhos: { 'content-type': 'text/plain' }, corpo: `User-Agent: *\nAllow: /\n\nSitemap: ${BASE}/sitemap.xml\n` },
     'GET /sitemap.xml': { cabecalhos: { 'content-type': 'application/xml' }, corpo: `<urlset><url><loc>${BASE}/</loc></url></urlset>` },
     'GET /api/estado': { status: 401, cabecalhos: { ...JSON_, 'cache-control': 'no-store' }, corpo: JSON.stringify({ erro: 'nao-autenticado', mensagem: 'Entre com a senha para continuar.' }) },
+    'GET /api/clientes/lista': { status: 401, cabecalhos: { ...JSON_, 'cache-control': 'no-store' }, corpo: JSON.stringify({ erro: 'nao-autenticado', mensagem: 'Entre com a senha para continuar.' }) },
     'POST /api/login': { status: 403, cabecalhos: JSON_, corpo: JSON.stringify({ erro: 'origem-invalida', mensagem: 'Requisição de outra origem.' }) },
   };
 }
@@ -68,8 +69,10 @@ describe('conferirSite', () => {
       'Fotos guardadas por um ano',
       'SITE_URL no sitemap e no robots.txt',
       'API (Pages Functions)',
+      'API da tela Clientes',
       'Variáveis do painel na Cloudflare',
     ]);
+    expect(lista.find((c) => c.item === 'API da tela Clientes')?.detalhe).toBe('a lista dos clientes só abre com a sessão do painel (401 sem ela)');
     expect(lista.find((c) => c.item === 'Versão no ar (versao.json)')?.detalhe).toBe('commit 0123456 (gerado em 2026-10-05T12:00:00.000Z)');
     expect(lista.find((c) => c.item === 'PDF completo')?.detalhe).toBe('1,7 MB (o critério é até 8 MB)');
   });
@@ -111,6 +114,16 @@ describe('conferirSite', () => {
     ],
     ['sitemap com o endereço de teste', (s) => void (s['GET /sitemap.xml'].corpo = '<urlset><url><loc>http://localhost:4173/</loc></url></urlset>'), `SITE_URL no sitemap e no robots.txt: o sitemap não cita ${BASE}/ (confira SITE_URL no build)`],
     ['API sem as Pages Functions (404 do site)', (s) => void delete s['GET /api/estado'], 'API (Pages Functions): respondeu 404 sem JSON: as Pages Functions não estão no ar (confira a pasta functions/ e o _routes.json)'],
+    [
+      'sem as Functions da tela Clientes (deploy anterior à fase 8b)',
+      (s) => void delete s['GET /api/clientes/lista'],
+      'API da tela Clientes: respondeu 404 sem JSON: as Functions da tela Clientes não estão no ar (confira a pasta functions/api/clientes/)',
+    ],
+    [
+      'a lista dos clientes aberta sem sessão',
+      (s) => void (s['GET /api/clientes/lista'] = { cabecalhos: JSON_, corpo: '{"clientes":[]}' }),
+      'API da tela Clientes: respondeu 200 (sem código), esperado 401 nao-autenticado',
+    ],
     ['variáveis faltando', (s) => void (s['POST /api/login'] = { status: 500, cabecalhos: JSON_, corpo: JSON.stringify({ erro: 'configuracao', mensagem: 'Falta configurar na Cloudflare: GITHUB_TOKEN, LIMITES.' }) }), 'Variáveis do painel na Cloudflare: Falta configurar na Cloudflare: GITHUB_TOKEN, LIMITES.'],
   ])('%s', async (_caso, mudar, esperado) => {
     expect(falhas(await conferir(mudar))).toEqual([esperado]);
````

- [ ] **Passo 2: rode e veja falhar**

```bash
npx vitest run scripts/conferir/conferir.test.ts
```

Esperado: `Test Files  1 failed (1)` e `Tests  3 failed | 22 passed (25)`: a lista ainda tem 13 conferências.

- [ ] **Passo 3: a conferência nova**

````diff
diff --git a/scripts/conferir/conferir.ts b/scripts/conferir/conferir.ts
index 25dfc46..8904b3c 100644
--- a/scripts/conferir/conferir.ts
+++ b/scripts/conferir/conferir.ts
@@ -143,6 +143,18 @@ const CONFERENCIAS: [string, Conferir][] = [
       return cache(r, 'no-store');
     },
   ],
+  [
+    'API da tela Clientes',
+    async ({ pedir }) => {
+      // As Functions em functions/api/clientes/ (fase 8b): sem a sessão do painel, a lista dos clientes não abre.
+      const r = await pedir('/api/clientes/lista');
+      const corpo = (await r.json().catch(() => null)) as { erro?: string } | null;
+      if (!corpo) return [`respondeu ${r.status} sem JSON: as Functions da tela Clientes não estão no ar (confira a pasta functions/api/clientes/)`];
+      if (r.status !== 401 || corpo.erro !== 'nao-autenticado') return [`respondeu ${r.status} (${corpo.erro ?? 'sem código'}), esperado 401 nao-autenticado`];
+      const erros = cache(r, 'no-store');
+      return erros.length > 0 ? erros : 'a lista dos clientes só abre com a sessão do painel (401 sem ela)';
+    },
+  ],
   [
     'Variáveis do painel na Cloudflare',
     async ({ pedir }) => {
````

```bash
npx vitest run scripts/conferir/conferir.test.ts
```

Esperado: `Test Files  1 passed (1)` e `Tests  25 passed (25)`.

- [ ] **Passo 4: os testes de ponta a ponta**

`e2e/painel/telas/clientes.spec.ts`:

````ts
import AxeBuilder from '@axe-core/playwright';
import { expect, test, type APIRequestContext, type Page } from '@playwright/test';
import { entrarNoPainel, ipDeTeste } from './apoio-telas';

// Os clientes ficam no D1 de mentira do servidor das telas: estes testes não mexem no repositório de mentira dos outros.
test.use({ extraHTTPHeaders: ipDeTeste(41) });
test.describe.configure({ mode: 'serial' });

const PEDIDO = {
  razaoSocial: 'Pet Shop Ponta a Ponta Ltda',
  nomeFantasia: '',
  cnpj: '11.444.777/0001-61',
  contato: 'João Lima',
  email: 'pedido@pontaaponta.test',
  cep: '89665-000',
  rua: 'Rua Fortunato Melotto',
  numero: '297',
  complemento: '',
  bairro: 'Centro',
  cidade: 'Capinzal',
  uf: 'SC',
};

type EmailNaCaixa = { to: string[]; subject: string; text: string };

async function caixaDeSaida(request: APIRequestContext): Promise<EmailNaCaixa[]> {
  return (await (await request.get('/__teste/emails')).json()) as EmailNaCaixa[];
}

const clientesNoMenu = (page: Page) => page.getByRole('navigation', { name: 'Telas do painel' }).getByRole('link', { name: /Clientes/ });

async function semViolacoes(page: Page) {
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
}

test('um pedido de cadastro aparece no menu e na tela; aprovar como Lojista manda o e-mail com o link para entrar', async ({ page, request }) => {
  await request.post('/__teste/cliente-pendente', { data: PEDIDO });
  await entrarNoPainel(page, '/admin/clientes');
  await expect(clientesNoMenu(page)).toContainText('(1 aguardando aprovação)');
  const cartao = page.getByRole('article', { name: 'Pet Shop Ponta a Ponta Ltda' });
  await expect(cartao.getByText('Rua Fortunato Melotto, 297 - Centro - Capinzal/SC - CEP 89665-000')).toBeVisible();
  await semViolacoes(page);

  await cartao.getByRole('button', { name: 'Aprovar como Lojista' }).click();
  await expect(page.getByText('Pet Shop Ponta a Ponta Ltda aprovado como Lojista. O e-mail de aprovação foi enviado para pedido@pontaaponta.test.')).toBeFocused();
  await expect(clientesNoMenu(page)).not.toContainText('aguardando');
  const email = (await caixaDeSaida(request)).find((e) => e.to[0] === 'pedido@pontaaponta.test');
  expect(email?.subject).toBe('Cadastro aprovado na Pacce Coleiras');
  expect(email?.text).toContain('/entrar');
});

test('cadastrar quem já compra, mudar a categoria, bloquear e excluir, tudo sem Publicar', async ({ page, request }) => {
  await entrarNoPainel(page, '/admin/clientes');
  await page.getByRole('button', { name: '+ Novo cliente' }).click();
  await page.getByRole('button', { name: 'Cadastrar cliente' }).click();
  await expect(page.getByLabel('Razão social')).toBeFocused();
  await semViolacoes(page);

  await page.getByLabel('Razão social').fill('Agropecuária Ponta a Ponta Ltda');
  await page.getByLabel('CNPJ').fill('11.222.333/0001-81');
  await page.getByLabel('Contato').fill('Maria Souza');
  await page.getByLabel('E-mail').fill('compras@pontaaponta.test');
  await page.getByLabel('CEP').fill('89665-000');
  await page.getByLabel('Rua').fill('Rua Fortunato Melotto');
  await page.getByLabel('Número').fill('297');
  await page.getByLabel('Bairro').fill('Centro');
  await page.getByLabel('Cidade').fill('Capinzal');
  await page.getByLabel('UF').selectOption('SC');
  await page.getByRole('radio', { name: 'Atacado' }).check();
  await page.getByRole('button', { name: 'Cadastrar cliente' }).click();
  await expect(page.getByText(/^Agropecuária Ponta a Ponta Ltda cadastrado como Atacado\. O e-mail de boas-vindas foi enviado/)).toBeVisible();
  expect((await caixaDeSaida(request)).some((e) => e.to[0] === 'compras@pontaaponta.test' && e.subject === 'Sua conta no catálogo da Pacce Coleiras')).toBe(true);
  await expect(page.getByRole('banner').getByText('Nada para publicar')).toBeVisible();

  const lista = page.getByRole('region', { name: /Clientes cadastrados/ });
  await lista.getByRole('button', { name: /Agropecuária Ponta a Ponta Ltda/ }).click();
  await page.getByRole('radio', { name: 'Lojista' }).check();
  await page.getByRole('button', { name: 'Salvar alterações' }).click();
  await expect(page.getByText('Dados de Agropecuária Ponta a Ponta Ltda salvos.')).toBeVisible();
  await expect(lista.getByRole('button', { name: /Agropecuária Ponta a Ponta Ltda/ })).toContainText('Lojista');

  await lista.getByRole('button', { name: /Agropecuária Ponta a Ponta Ltda/ }).click();
  await page.getByRole('button', { name: 'Bloquear acesso' }).click();
  await expect(lista.getByRole('button', { name: /Agropecuária Ponta a Ponta Ltda/ })).toContainText('Bloqueado');

  await lista.getByRole('button', { name: /Agropecuária Ponta a Ponta Ltda/ }).click();
  await page.getByRole('button', { name: 'Excluir cliente…' }).click();
  await page.getByRole('dialog', { name: 'Excluir Agropecuária Ponta a Ponta Ltda?' }).getByRole('button', { name: 'Excluir cliente' }).click();
  await expect(page.getByText('Agropecuária Ponta a Ponta Ltda excluído.')).toBeVisible();
  await expect(lista.getByRole('button', { name: /Agropecuária Ponta a Ponta Ltda/ })).toHaveCount(0);
});
````

````diff
diff --git a/e2e/painel/telas/layout.spec.ts b/e2e/painel/telas/layout.spec.ts
index 54089b0..4c9ad4c 100644
--- a/e2e/painel/telas/layout.spec.ts
+++ b/e2e/painel/telas/layout.spec.ts
@@ -9,6 +9,7 @@ const TELAS = [
   { caminho: '/admin', titulo: 'Produtos' },
   { caminho: '/admin/produto?id=coleira-dupla-de-polipropileno', titulo: 'Coleira Dupla de Polipropileno' },
   { caminho: '/admin/precos', titulo: 'Preços' },
+  { caminho: '/admin/clientes', titulo: 'Clientes' },
   { caminho: '/admin/linhas', titulo: 'Linhas e categorias' },
   { caminho: '/admin/cores', titulo: 'Cores' },
   { caminho: '/admin/configuracoes', titulo: 'Configurações' },
@@ -94,6 +95,22 @@ test.describe('acessibilidade e celular', () => {
     });
   }
 
+  test('no celular, os 7 rótulos do menu de baixo cabem na largura de cada tela, de 304 a 390 px', async ({ page }) => {
+    await page.setViewportSize({ width: 304, height: 700 });
+    await entrarNoPainel(page);
+    for (const largura of [304, 320, 360, 390]) {
+      await page.setViewportSize({ width: largura, height: 700 });
+      const medidas = await page.getByRole('navigation', { name: 'Telas do painel' }).evaluate((menu) =>
+        [...menu.querySelectorAll('a')].map((link) => {
+          const rotulo = [...link.querySelectorAll('span')].find((s) => getComputedStyle(s).display !== 'none');
+          return { texto: rotulo?.textContent, sobra: Math.floor(link.getBoundingClientRect().width - (rotulo?.getBoundingClientRect().width ?? 0)) };
+        }),
+      );
+      expect(medidas, `${largura} px`).toHaveLength(7);
+      expect(medidas.filter((m) => m.sobra < 0), `${largura} px`).toEqual([]);
+    }
+  });
+
   test('no computador, ao lado da pré-visualização, a legenda do ponto de anatomia tem largura para escrever', async ({ page }) => {
     await entrarNoPainel(page, '/admin/produto?id=cinto-para-carpinteiro-couro-cromo');
     const foto = page.getByRole('region', { name: 'Fotos' }).getByRole('listitem').first();
````

```bash
npx tsc --noEmit
npm run build:teste
npx playwright test --project=telas --workers=4 e2e/painel/telas/clientes.spec.ts e2e/painel/telas/layout.spec.ts
```

Esperado: `tsc` sem saída; o build termina com a rota `/admin/clientes` na lista; `29 passed`.

- [ ] **Passo 5: as capturas do guia**

````diff
diff --git a/scripts/guia/capturar.ts b/scripts/guia/capturar.ts
index 271b09a..7f33713 100644
--- a/scripts/guia/capturar.ts
+++ b/scripts/guia/capturar.ts
@@ -196,6 +196,28 @@ try {
   await entrar(celular, '/admin/produto?id=guia-de-exemplo');
   await celular.getByRole('heading', { name: NOME, level: 1 }).waitFor();
   await salvar('14-celular', celular);
+
+  // Clientes (no fim, para o número de pedidos no menu não aparecer nas outras capturas): um pedido de cadastro do site e
+  // dois clientes cadastrados, um deles com o mesmo CNPJ do pedido. Tudo no banco de mentira do servidor local.
+  const endereco = { cep: '89665-000', rua: 'Rua Fortunato Melotto', numero: '297', complemento: '', bairro: 'Centro', uf: 'SC' };
+  const boaVista = { ...endereco, razaoSocial: 'Agropecuária Boa Vista Ltda', nomeFantasia: 'Boa Vista Agro', cnpj: '11.222.333/0001-81', contato: 'Maria Souza', email: 'compras@boavista.com.br', cidade: 'Capinzal' };
+  const petShop = { ...endereco, razaoSocial: 'Pet Shop Exemplo Ltda', nomeFantasia: '', cnpj: '11.444.777/0001-61', contato: 'João Lima', email: 'joao@petexemplo.com.br', cidade: 'Chapecó' };
+  const filial = { ...boaVista, nomeFantasia: 'Boa Vista Agro (filial)', contato: 'Ana Lima', email: 'filial@boavista.com.br', cidade: 'Joaçaba' };
+  await pagina.goto('/admin/clientes');
+  // O preço mudado na captura dos Preços não interessa aqui: sem o rascunho, a tela aparece como a loja a vê no dia a dia.
+  await pagina.getByRole('button', { name: 'Descartar rascunho' }).click();
+  await pagina.getByRole('dialog', { name: 'Descartar o rascunho?' }).getByRole('button', { name: 'Descartar rascunho' }).click();
+  // Pelo `fetch` da própria página, que leva o cookie da sessão (o do Playwright não manda cookie `Secure` para http).
+  await pagina.evaluate(async (corpos) => {
+    for (const corpo of corpos) await fetch('/api/clientes/salvar', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(corpo) });
+  }, [{ dados: boaVista, categoria: 'lojista' }, { dados: petShop, categoria: 'atacado' }]);
+  await pagina.request.post('/__teste/cliente-pendente', { data: filial });
+  await pagina.reload();
+  await pagina.getByRole('heading', { name: 'Aguardando aprovação (1)' }).waitFor();
+  await pagina.getByRole('heading', { name: 'Clientes cadastrados (2)' }).waitFor();
+  await salvar('18-clientes', pagina);
+  await pagina.getByRole('region', { name: /Clientes cadastrados/ }).getByRole('button', { name: /Pet Shop Exemplo Ltda/ }).click();
+  await salvar('19-ficha-do-cliente', pagina.getByRole('region', { name: 'Pet Shop Exemplo Ltda' }));
 } finally {
   await navegador.close();
   await servidor.fechar();
````

```bash
npx tsc --noEmit
npm run guia:capturas
git status --short docs/guia-do-painel
```

Esperado:
- a lista das capturas termina em `18-clientes.png` e `19-ficha-do-cliente.png`;
- o `git status` mostra as duas novas e as que têm o menu: `02-produtos`, `12-historico`, `14-celular` e `15-precos`.

Abra `18-clientes.png` e `19-ficha-do-cliente.png` e confira:
- o pedido da filial com "CNPJ já cadastrado em Agropecuária Boa Vista Ltda.";
- os dois clientes na lista;
- o número 1 ao lado de "Clientes" no menu;
- a ficha de Pet Shop Exemplo Ltda com a categoria Atacado marcada.

Alguma outra captura pode aparecer no `git status` mudada em poucos pixels sem motivo, como a `10-publicar` (o nome da foto muda a cada rodada). Volte essa com `git checkout -- docs/guia-do-painel/<nome>.png`.

- [ ] **Passo 6: o guia do painel, a operação e o README**

````diff
diff --git a/docs/guia-do-painel.md b/docs/guia-do-painel.md
index 0808d5e..e061ea5 100644
--- a/docs/guia-do-painel.md
+++ b/docs/guia-do-painel.md
@@ -178,3 +178,25 @@ Cada tamanho ou variante tem um preço em cada categoria, **Lojista** e **Atacad
 
 - **Descartar alterações dos preços:** volta todos os preços aos publicados.
 - Os preços são publicados com o botão **Publicar**, como os produtos, e ficam no **Histórico** (dá para desfazer). Excluir um produto, ou um tamanho, tira o preço dele na mesma publicação.
+
+## 16. Clientes
+
+Os clientes que vão ver os preços no site ficam na tela **Clientes**. Tudo o que você faz nela vale na hora, sem **Publicar**: os clientes ficam num banco de dados à parte, e não no catálogo. Por isso eles também não aparecem no **Histórico**.
+
+![A tela Clientes, com um pedido de cadastro aguardando aprovação, o aviso de CNPJ já cadastrado e a lista dos clientes](guia-do-painel/18-clientes.png)
+
+- **Aguardando aprovação:** os pedidos de cadastro que chegam pelo site, com todos os dados. O número ao lado de **Clientes**, no menu, diz quantos esperam.
+  - **Aprovar como Lojista** ou **Aprovar como Atacado** libera o cliente na categoria escolhida. Ele recebe um e-mail com o link para entrar.
+  - **Corrigir dados** abre a ficha para arrumar algo antes de aprovar.
+  - **Recusar…** apaga o pedido e manda um e-mail curto dizendo que o cadastro não foi aprovado, com o WhatsApp da loja.
+  - **CNPJ já cadastrado em…** avisa que outro cliente tem o mesmo CNPJ. Pode ser outra pessoa da mesma empresa, com outro e-mail: confira antes de aprovar.
+- **+ Novo cliente:** cadastra quem já compra hoje, sem esperar o pedido. Preencha os dados, escolha a categoria e clique em **Cadastrar cliente**. O cliente já entra aprovado e recebe um e-mail de boas-vindas. No site, ele entra só com o e-mail, sem senha.
+- **Buscar:** acha o cliente pelo nome, pelo e-mail ou pelo CNPJ (com ou sem pontuação).
+- **Ficha do cliente:** clique no nome na lista. Dá para corrigir todos os dados, inclusive o e-mail e o CNPJ, e mudar a categoria. O cliente vê só os preços da categoria dele, sem saber que existem outras.
+
+![A ficha de um cliente, com os dados, a categoria de preço e os botões Bloquear acesso e Excluir cliente](guia-do-painel/19-ficha-do-cliente.png)
+
+- **Bloquear acesso:** o cliente não entra mais no site, e quem estava dentro sai na hora. Os dados ficam guardados, e **Desbloquear acesso** devolve tudo como estava.
+- **Excluir cliente…:** apaga o cadastro na hora, sem como desfazer.
+- **Se o e-mail não sair** (limite do dia ou serviço fora do ar), a ação vale do mesmo jeito, e a tela avisa: "O e-mail não foi enviado; avise o cliente pelo WhatsApp."
+- **Antes de a área do cliente entrar no ar no site,** os clientes ainda não conseguem entrar. Dá para cadastrar e organizar a lista antes. Enquanto os e-mails não estiverem ligados, a tela também avisa isso.
````

````diff
diff --git a/docs/operacao.md b/docs/operacao.md
index 9d5addd..3308a62 100644
--- a/docs/operacao.md
+++ b/docs/operacao.md
@@ -18,6 +18,7 @@ Nada aqui pede programação. Os comandos rodam na pasta do projeto, num termina
 8. [Limites do plano gratuito](#8-limites-do-plano-gratuito)
 9. [CPU das Functions e as iterações da senha](#9-cpu-das-functions-e-as-iterações-da-senha)
 10. [Problemas comuns](#10-problemas-comuns)
+11. [Área do cliente](#11-área-do-cliente)
 
 ## 1. Como o catálogo funciona
 
@@ -26,6 +27,7 @@ Nada aqui pede programação. Os comandos rodam na pasta do projeto, num termina
 - **Pages Functions:** a API do painel (`functions/api/`, só em `/api/*`). É ela que guarda o token do GitHub e grava os commits.
 - **Workers KV `LIMITES`:** conta as senhas erradas (5 em 15 minutos por endereço de internet).
 - **Preços (fase 8a).** Os preços por categoria (Lojista e Atacado) ficam em `content/precos.json`, gravado pela tela **Preços** do painel, em centavos. O build só confere esse arquivo (preço de produto ou tamanho que não existe derruba o build) e **nunca o publica**: nenhuma página, índice ou PDF tem preço, e o `npm run conferir` confirma que `/precos.json` e `/content/precos.json` dão 404. A tela também baixa e importa uma planilha do Excel (fase 8a2), lida e gravada no próprio navegador: a planilha não passa por servidor nenhum. Os preços só vão aparecer para os clientes com a área do cliente (fase 8b).
+- **Clientes (fase 8b).** Os clientes que verão os preços ficam num banco **D1** da Cloudflare (binding `DB`, só em Produção), e não no Git: os dados pessoais nunca entram no repositório. A tela **Clientes** do painel grava nele na hora, sem publicar, e as tabelas são criadas sozinhas na primeira requisição. Os e-mails aos clientes (aprovação, boas-vindas e recusa) saem pelo **Resend**, com a chave `RESEND_API_KEY`. O passo a passo está na seção 11.
 - **Cada publicação do painel é um commit**, que dispara um build. O painel mostra "No ar ✓" quando o site já tem a publicação (em geral de 3 a 5 minutos).
 - **Dois tipos de endereço.** O endereço principal, `https://<projeto>.pages.dev`, é o site de verdade e sempre mostra a publicação mais recente. Cada build também ganha um link com um número na frente (`https://<número>.<projeto>.pages.dev`): é um retrato daquela versão e nunca se atualiza. Use e divulgue só o endereço principal. O `/versao.json` de cada endereço diz de qual commit ele é.
 - **A marca.** O nome da loja (nos títulos das páginas, no rodapé, na mensagem do WhatsApp e nos PDFs), o e-mail, o telefone, o endereço, as redes sociais e o slogan vêm de **Configurações** no painel. Instagram, Facebook e slogan podem ficar vazios, e o que estiver vazio não aparece. O logo e os ícones do site saem do PDF do logo da loja, `assets/marca/logo-pacce.pdf`, pelo `npm run logos`. Esse passo conhece este PDF (as cores e a posição de cada parte do logo): trocar o arquivo por um logo de outro desenho **não é só substituir**, pede ajuste no programa que lê o PDF (`scripts/marca/logo-do-pdf.ts`) e nos testes dele, então peça a quem programa. Trocar nome, e-mail, redes e slogan não pede isso: é só em **Configurações**.
@@ -138,9 +140,9 @@ Se o `SITE_URL` não for o endereço real do site, o `npm run conferir` (2.6) ac
 npm run conferir -- https://<projeto>.pages.dev
 ```
 
-Tem de terminar em **"13 de 13 conferências passaram."**
+Tem de terminar em **"14 de 14 conferências passaram."**
 - Se "Variáveis do painel na Cloudflare" falhar, a mensagem diz quais faltam.
-- Se "API (Pages Functions)" falhar com 404, as Functions não foram publicadas: confira se a pasta `functions/` está no repositório e o log do build.
+- Se "API (Pages Functions)" ou "API da tela Clientes" falhar com 404, as Functions não foram publicadas: confira se a pasta `functions/` (com a subpasta `functions/api/clientes/`) está no repositório e o log do build.
 - Se só "Navegação entre páginas (segmentos do Next)" falhar, o site funciona (cada clique carrega a página inteira, um pouco mais devagar): anote e siga; quem cuida do código vê depois.
 
 ### 2.7 Entrar no painel
@@ -240,7 +242,7 @@ Quando o token vence, o painel não abre: mostra "Não foi possível abrir o pai
    - Se o DNS do domínio estiver na Cloudflare, a Cloudflare cria o registro sozinha.
    - Se estiver em outro lugar, crie no provedor o registro **CNAME** que a Cloudflare mostrar (`catalogo` → `<projeto>.pages.dev`) e espere a verificação (de minutos a horas).
 2. Troque `SITE_URL` (Production e Preview) pelo endereço novo, com `https://`, e use **Retry deployment**: os QR codes e os botões de pedido dos PDFs, o sitemap e as prévias dos links passam a usar o domínio.
-3. `npm run conferir -- https://catalogo.pacce.com.br` tem de dar 13 de 13.
+3. `npm run conferir -- https://catalogo.pacce.com.br` tem de dar 14 de 14.
 4. No painel, entre de novo (a sessão é por endereço).
 5. **Regra contra tentativas em rajada** (só com a zona do domínio na Cloudflare): **Security** → **WAF** → **Rate limiting rules** → **Create rule**:
    - *If incoming requests match:* **URI Path** *equals* `/api/login`;
@@ -267,6 +269,8 @@ O endereço `<projeto>.pages.dev` continua funcionando. Para mandar quem chega p
 | Pages Functions | 100.000 requisições por dia, 10 ms de CPU por requisição | só o painel usa |
 | Workers KV | 1.000 gravações e 100.000 leituras por dia | só as senhas erradas gravam |
 | API do GitHub | 5.000 requisições por hora com o token | umas 6 por publicação |
+| D1 (banco dos clientes) | 500 MB por banco, 5 milhões de linhas lidas e 100.000 gravadas por dia | a tela Clientes: dezenas de clientes cabem com muita folga |
+| Resend (e-mails) | 3.000 por mês e 100 por dia | um e-mail por aprovação, boas-vindas ou recusa |
 | Custo | **R$ 0** | nenhum cartão cadastrado; a conta mostra o plano Free |
 
 ## 9. CPU das Functions e as iterações da senha
@@ -300,3 +304,33 @@ O endereço `<projeto>.pages.dev` continua funcionando. Para mandar quem chega p
 | O site mostra uma versão antiga (menos produtos, o produto novo não aparece) mesmo com o painel em No ar ✓ | você está num link de implantação (com um número na frente do endereço) ou numa aba antiga | abra o endereço principal e recarregue com Ctrl+F5; o `/versao.json` mostra o commit no ar, para comparar com o do GitHub |
 | O build passa, mas falha em `npx wrangler deploy` (o log fala em Worker e OpenNext) | o projeto foi criado como Worker, e não como Pages | apague o Worker e recrie pelo caminho do Pages (aviso da seção 2.5) |
 | O `npm run conferir` acusa o `SITE_URL` (o `robots.txt` e o sitemap citam outro endereço) | a variável tem um endereço diferente do real, ou o de exemplo | corrija o `SITE_URL` em Production e em Preview (seção 2.5) e use **Retry deployment** |
+| A tela Clientes diz "A lista de clientes ainda não foi ligada" | o banco D1 não foi criado ou não está ligado como `DB` em Production (nas prévias ele nunca fica ligado) | seção 11.1 |
+| A tela Clientes avisa "Os e-mails ainda não estão ligados" | falta a chave `RESEND_API_KEY` | seção 11.2 |
+| "O e-mail não foi enviado; avise o cliente pelo WhatsApp." | limite do dia do Resend (100), domínio que deixou de estar verificado ou Resend fora do ar | avise o cliente; se repetir, confira o domínio e a chave no Resend (seção 11.2) |
+
+## 11. Área do cliente
+
+A área do cliente (fase 8 da spec) entra no ar em partes. Esta seção cresce a cada parte; por ora, ela liga a tela **Clientes** do painel.
+
+### 11.1 Banco dos clientes (D1)
+
+Não depende de nada: dá para fazer a qualquer hora. Sem ele, a tela Clientes diz que a lista ainda não foi ligada.
+
+1. No painel da Cloudflare, abra **Storage & Databases** → **D1 SQL Database** (se não achar, digite "D1" na busca) → **Create Database** → nome `catalogo-clientes` → deixe a localização automática → **Create**.
+2. No projeto (**Workers & Pages** → o projeto): **Settings** → **Bindings** → **Add** → **D1 database**: *Variable name* `DB`, *D1 database* `catalogo-clientes`, em **Production**. Não ligue o banco em Preview: os links de prévia não devem tocar os dados dos clientes.
+3. Bindings novos só valem para os próximos deploys: **Deployments** → o último de *Production* → **⋯** → **Retry deployment**.
+4. **Confira:** no painel, a tela **Clientes** abre com "Nenhum cliente cadastrado ainda." As tabelas são criadas sozinhas na primeira vez que a tela abre: não é preciso colar SQL no console do D1.
+
+O D1 guarda um histórico automático de 7 dias (*Time Travel*, no plano grátis), que permite voltar o banco no tempo pelo painel da Cloudflare em caso de acidente. Um cliente excluído some da tela na hora, mas ainda fica nesse histórico por até 7 dias.
+
+### 11.2 E-mails (Resend)
+
+Depende de mexer no DNS de `pacce.com.br`. Até lá, aprovar, cadastrar e recusar funcionam, mas o cliente não recebe o aviso, e a tela Clientes diz isso.
+
+1. Crie uma conta em `resend.com` (plano Free: 3.000 e-mails por mês e 100 por dia). Confira nos termos se o plano grátis aceita uso comercial.
+2. **Domains** → **Add Domain** → `pacce.com.br`. Escolha a região mais perto do Brasil que aparecer na lista. Deixe desligados o rastreamento de aberturas e de cliques: os e-mails são avisos, e os links não devem passar por outro endereço.
+3. O Resend mostra os registros de DNS que pedir (em geral um MX e um TXT num subdomínio `send`, e um TXT `resend._domainkey`). Cadastre-os no DNS de `pacce.com.br` exatamente como aparecem. Eles não mexem no e-mail que a loja já usa. Se o domínio ainda não tiver um registro `_dmarc`, crie um TXT com nome `_dmarc` e valor `v=DMARC1; p=none;`.
+4. Espere o domínio ficar **Verified** (de minutos a algumas horas).
+5. **API Keys** → **Create API Key** → nome `catalogo`, permissão *Sending access*, domínio `pacce.com.br` → copie a chave (começa com `re_`). **Não cole a chave em conversa, e-mail ou print.**
+6. No projeto da Cloudflare: **Settings** → **Variables and Secrets** → **Production** → **Add** → `RESEND_API_KEY`, tipo *Secret*, com a chave → **Save** → **Retry deployment** (passo 3 da seção 11.1).
+7. **Confira:** o aviso "Os e-mails ainda não estão ligados" some da tela Clientes. Cadastre um cliente de teste com o seu próprio e-mail: o e-mail de boas-vindas chega em até um minuto (olhe também o spam), de `Pacce Coleiras <catalogo@pacce.com.br>`, e a resposta vai para o e-mail da loja em **Configurações**. Depois, exclua o cliente de teste.
````

````diff
diff --git a/README.md b/README.md
index 84b5f84..8b21411 100644
--- a/README.md
+++ b/README.md
@@ -64,7 +64,7 @@ Abra `http://127.0.0.1:4175/admin` e entre com essa senha. `PAINEL_CONTEUDO=scri
 | `npm run servir` | serve `out/` na porta 4173 |
 | `npm run painel:local` | painel e API locais, com GitHub de mentira, na porta 4175 (exige `PAINEL_SENHA`) |
 | `npm run gerar-hash-senha` | gera o `ADMIN_SENHA_HASH` a partir da senha do painel ([Operação](docs/operacao.md#5-trocar-a-senha-do-painel)) |
-| `npm run conferir -- <url>` | confere o site publicado, só lendo (cabeçalhos, páginas, navegação, versão, preços fora do site, PDF, API): 13 conferências |
+| `npm run conferir -- <url>` | confere o site publicado, só lendo (cabeçalhos, páginas, navegação, versão, preços fora do site, PDF, API do painel e da tela Clientes): 14 conferências |
 | `npm run guia:capturas` | refaz as imagens do guia do painel (depois de `npm run build:teste`) |
 | `npm run logos` | refaz os logos de `public/marca`, o ícone do site e o `favicon.ico` a partir do PDF do logo (`assets/marca/logo-pacce.pdf`) |
 | `npm run importar` | a importação do protótipo (fase 1; não roda de novo) |
````

- [ ] **Passo 7: a suíte inteira e o e2e inteiro**

```bash
npx tsc --noEmit
npx vitest run
npx playwright test --workers=4
```

Esperado:
- `tsc` sem saída;
- `Test Files  179 passed (179)` e `Tests  1691 passed (1691)`;
- `140 passed` e `41 skipped`.

Se algum teste de tela falhar por tempo, rode o arquivo dele sozinho (Restrições globais).

- [ ] **Passo 8: commit**

```bash
git add README.md docs e2e scripts
git commit -m "feat: tela Clientes de ponta a ponta no e2e, no guia do painel e na operação (D1 e Resend), e a 14ª conferência do site no ar"
```

---

### Task 9: revisão, OK do João, merge, conferência no ar e o banco

- [ ] **Passo 1: revisão independente da branch inteira.**
  - Peça uma revisão (`superpowers:requesting-code-review`) no modelo mais capaz, com o "Foco da revisão" deste plano e a §7.12 da spec.
  - Corrija o que ela achar, os menores também, cada um com um teste que falha antes e passa depois: o João pede isso desde a fase 7a.
  - Rode de novo a suíte inteira e o e2e inteiro.

- [ ] **Passo 2: peça o OK do João,** em poucas linhas:
  - o que entra: a tela Clientes no painel, que só funciona depois de criar o banco;
  - o que não muda: o site público;
  - o que a revisão achou e o que foi corrigido.

  Sem o OK, pare aqui.

- [ ] **Passo 3: merge e push**

```bash
git switch main
git pull --ff-only
git merge --ff-only fase-8b1-clientes-no-painel
git push
```

- [ ] **Passo 4: confira o site no ar** (espere o build da Cloudflare, de 3 a 5 minutos)

```bash
curl -s https://catalogo-3yn.pages.dev/versao.json
NODE_OPTIONS=--use-system-ca npm run conferir -- https://catalogo-3yn.pages.dev
```

Esperado: o commit do merge no `versao.json` e "14 de 14 conferências passaram." Nesta máquina, sem o `--use-system-ca`, o comando dá `fetch failed`.

- [ ] **Passo 5: o banco D1** (o João cria; o agente guia e confere)
  - Proponha ao João criar o banco agora. São uns 5 minutos, não dependem do DNS e já deixam a loja cadastrar os clientes de hoje.
  - Guie pela seção 11.1 de `docs/operacao.md`, uma etapa por vez, esperando o relato de cada uma.
  - Depois do **Retry deployment**, peça que ele abra **Clientes** no painel. Esperado:
    - "Nenhum cliente cadastrado ainda.";
    - o aviso "Os e-mails ainda não estão ligados", porque o Resend fica para quando o DNS puder ser mexido (seção 11.2).
  - Se ele quiser testar, peça que cadastre um cliente de exemplo e depois o exclua.
  - Se o João preferir deixar o banco para depois, a fase termina no passo 4. A tela Clientes diz o que falta, e o resto do painel funciona igual.

- [ ] **Passo 6: atualize a memória do projeto** com:
  - o estado (8b1 no ar, banco criado ou não);
  - os números;
  - as lições;
  - a próxima fase: o plano da 8b2, numa sessão nova.
