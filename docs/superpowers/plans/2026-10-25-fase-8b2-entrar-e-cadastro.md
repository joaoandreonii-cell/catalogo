# Fase 8b2: entrar e cadastro (Plano de implementação)

> **Para agentes:** SUB-SKILL OBRIGATÓRIA: use superpowers:subagent-driven-development (recomendado) ou superpowers:executing-plans para implementar este plano tarefa por tarefa. Os passos usam caixas (`- [ ]`) para acompanhar.

**Objetivo:** o site ganha as páginas da área do cliente:
- **`/cadastro`:** o formulário, o aceite da Política e o código que confirma o e-mail;
- **`/entrar`:** o código de 6 números por e-mail, sem senha;
- **`/conta`:** os dados da empresa, "Sair" e "Excluir minha conta";
- **`/privacidade`:** a Política de Privacidade.

Tudo fica protegido pela verificação contra robôs (Turnstile), com sessões de 6 meses e limites contra abuso. A área só aparece no site quando a chave pública do Turnstile estiver no build. Até lá, o site público continua igual, com um único acréscimo: o link "Política de privacidade" no rodapé.

**Arquitetura:**
- **Banco:** a versão 2 do esquema traz sessões, códigos e tentativas. Bloquear ou excluir um cliente derruba as sessões dele na mesma transação.
- **Rotas:** sete Pages Functions novas em `functions/api/cliente/`. Elas usam a sessão do cliente (o cookie `pc_cliente`, só em `/api`), nunca a do painel.
- **Segredos:**
  - o código fica guardado como HMAC, com o `CLIENTE_SEGREDO`;
  - o token da sessão fica guardado como hash;
  - o e-mail do código de entrar sai depois da resposta (`waitUntil`), para o tempo dela não revelar quem é cliente.
- **No navegador:**
  - fica só um sinal com o nome de quem entrou, e sem ele a página não chama a API;
  - os preços nunca ficam guardados;
  - o build de teste usa uma chave de Turnstile de mentira, que não carrega nada da Cloudflare.
- **Política de Privacidade:** usa a razão social e o CNPJ da loja, dois campos novos em Configurações.

**Tecnologias:**
- Next.js 16 (export estático), React 19 e Tailwind 4;
- Vitest 5 com Testing Library, e Playwright 1.63 com axe;
- `node:sqlite`, do Node 24, só nos testes e no painel local.

Nada é instalado.

**Spec:** [docs/superpowers/specs/2026-10-22-fase-8-area-do-cliente-design.md](../specs/2026-10-22-fase-8-area-do-cliente-design.md):
- §7.1 a §7.4, §7.6, §7.8, §7.9 e §9: o comportamento da área do cliente;
- §7.12: a divisão da 8b;
- **§7.13:** os detalhes decididos neste plano, conferidos num protótipo.

O João aprovou a spec em 22/10/2026 e pediu o mínimo de intervenção.

## Restrições globais

- **Idioma e estilo:** textos de tela, comentários, nomes, testes e commits em português do Brasil, no estilo do código vizinho.
- **Nenhuma dependência nova:** `package.json` e `package-lock.json` não mudam.
  - As Functions não carregam pacotes de fora, nem o zod: `src/lib/api/independencia.test.ts` confere isso.
  - O D1 de mentira avisa "ExperimentalWarning: SQLite…" nos testes: é esperado.
- **Uma versão do banco que já foi ao ar nunca muda.** A versão 1 está no ar desde a 8b1, e um teste novo trava o texto dela. Esta fase acrescenta a versão 2.
- **O site público não muda** enquanto a chave `NEXT_PUBLIC_TURNSTILE_SITE_KEY` não estiver no build da Cloudflare: sem "Entrar", sem chamada à API. O único acréscimo é o link "Política de privacidade" no rodapé. O build de teste (`npm run build:teste`) liga a área com a chave de mentira `teste-local`.
- **A guarda `src/lib/precos/isolamento.test.ts` continua valendo:** nada em `src/lib/clientes/`, `src/componentes/clientes/` ou nas páginas novas importa preços. Nenhuma resposta do cliente traz a categoria.
- **`content/` não muda.** Os campos novos de Configurações (razão social e CNPJ) são opcionais: os arquivos de hoje continuam válidos.
- **Barra invertida:** arquivo com regex ou `\n` se edita com a ferramenta de edição de arquivos, nunca com `sed` ou `node -e` no Bash, porque as barras se perdem. Os blocos `diff` deste plano entram com `git apply`. No Bash, nunca rode `python` sem arquivo: ele trava.
- **Tipos:** rode `npx tsc --noEmit` ao fim de toda tarefa, e de novo depois de editar um e2e (o `next build` confere os tipos de `e2e/`).
- **Testes e carga da máquina:**
  - Não rode duas suítes ao mesmo tempo.
  - Os e2e rodam sempre com `--workers=4`.
  - Se um teste de tela falhar por tempo, com `ERR_ABORTED` ou com `net::ERR_NETWORK_IO_SUSPENDED`, rode o arquivo dele de novo, sozinho. No protótipo, `e2e/painel/telas/acessibilidade.spec.ts` (o editor com avisos) falhou uma vez em três e passou sozinho, também sem as mudanças desta fase.
- **O `npm run conferir`** passa de 14 para **15 conferências** (Task 9). Com o banco ainda desligado no ar, a 15ª passa dizendo "no ar, ainda sem o banco".
- **Merge na `main` e `git push` só com o OK do João:** o push publica o site.
- **O agente nunca cria conta, banco, chave nem segredo,** e nunca recebe senha, chave ou código. O banco, os segredos, o Turnstile e o Resend o João cria com a seção 11 de `docs/operacao.md`.

## Foco da revisão

1. **Não revelar quem é cliente.** Pedir o código de entrar para um e-mail ativo, pendente, bloqueado ou desconhecido dá a mesma resposta e a mesma tela. O e-mail sai depois da resposta. Um cadastro com um e-mail que já existe só é revelado depois do código certo. São os testes "pendente, bloqueado ou desconhecido…" (Task 3), "e-mail que já tem cadastro…" (Task 4) e "e-mail desconhecido…" (Task 7).
2. **O código e a sessão:**
   - o código vale 30 minutos, uma vez, e aceita 5 tentativas;
   - o de entrar não serve para o cadastro;
   - a sessão vale 6 meses, e o bloqueio ou a exclusão a derrubam na hora;
   - o cookie de um não abre o outro.

   São os testes de `acesso-no-banco.test.ts` (Task 1) e de `cliente.test.ts` e `conta-do-cliente.test.ts` (Tasks 3 e 4).
3. **A área desligada no ar** (sem banco, sem segredos ou sem a chave pública): as rotas dizem o que falta configurar, as páginas dizem "A área do cliente ainda não está disponível", o cabeçalho fica sem "Entrar", e a conferência continua verde. São os testes "sem o banco, o segredo dos códigos ou o do Turnstile…" (Task 3), "só tem 'Entrar' com a área do cliente ligada…" (Task 6) e "a área do cliente sem o banco ligado ainda conta como no ar" (Task 9).
4. **Os dados que o cliente muda em Minha conta:** o e-mail e o CNPJ ficam como estão, mesmo que a página mande outros. Se a loja mudou o cadastro depois que a tela abriu, a resposta é 409 e nada é gravado por cima. São os testes "salvar muda os dados, menos…" e "se a loja mudou o cadastro…" (Tasks 4 e 8).
5. **O cabeçalho no celular:** em 320 px, um quarto botão espremia o logo, por isso o "Entrar" e a conta vão para o "Menu" no celular. O visitante anônimo não faz nenhuma chamada à API. São os testes de `e2e/area-do-cliente.spec.ts` e de `celular.spec.ts` (Task 9).

---

## Antes de começar

- [ ] Atualize a `main`, confira o que entrou desde o plano e crie a branch:

```bash
cd "C:/APPs/PACCE COLEIRAS/catalogo"
git switch main
git fetch
git pull --ff-only
git log --oneline dfa619e..HEAD
git switch -c fase-8b2-entrar-e-cadastro
```

Esperado: depois de `dfa619e` (o plano foi conferido sobre ele), só o commit deste plano e, talvez, commits "Painel: …". Se aparecer outro commit de código, leia o que ele muda antes de seguir: os `diff` deste plano podem não entrar.

- [ ] Rode o ponto de partida:

```bash
npx tsc --noEmit
npx vitest run
```

Esperado: `tsc` sem saída; `Test Files  179 passed (179)` e `Tests  1700 passed (1700)`.

---

### Task 1: a versão 2 do banco, e bloquear ou excluir derruba as sessões

A versão 2 de `MIGRACOES` cria três tabelas:
- `sessoes`: o hash do token, o cliente e quando vence;
- `codigos`: um por e-mail e finalidade (`entrar` ou `cadastro`), com o HMAC, as tentativas e quando vence;
- `tentativas`: o que os limites contra abuso contam.

`acesso-no-banco.ts` tem o SQL delas:
- **`clienteDaSessao`:** só devolve um cliente ativo com a sessão em dia.
- **`conferirCodigo`:**
  - "certo" apaga o código;
  - a quinta tentativa errada também apaga, e devolve "esgotado";
  - um código vencido devolve "inexistente".
- **`faxinar`:** apaga o que venceu.

**Painel:** `mudarSituacao` e `apagarCliente` passam a rodar numa transação (`batch`):
- bloquear apaga as sessões, mas só se o bloqueio aconteceu de fato;
- excluir apaga as sessões e os códigos, antes do cliente.

As exclusões são explícitas, sem depender do `ON DELETE CASCADE`: a fidelidade do D1 de verdade às chaves estrangeiras não foi conferida.

**Arquivos:**
- Modificar: `src/lib/api/banco.ts`, `src/lib/api/clientes-no-banco.ts`
- Criar: `src/lib/api/acesso-no-banco.ts`
- Testes: criar `src/lib/api/acesso-no-banco.test.ts`; modificar `src/lib/api/banco.test.ts`

**Interfaces:**
- Consome: `prepararBanco`, `criarD1Falso`, `inserirCliente`, `mudarSituacao` e `apagarCliente` (8b1).
- Produz:
  - as constantes `DURACAO_DA_SESSAO_MS` (183 dias), `VALIDADE_DO_CODIGO_MS` (30 min) e `MAXIMO_DE_TENTATIVAS_DO_CODIGO` (5);
  - os tipos `FinalidadeDoCodigo` e `ConferenciaDoCodigo` (`'certo' | 'errado' | 'esgotado' | 'inexistente'`);
  - as funções `iguaisEmTempoConstante`, `guardarSessao`, `clienteDaSessao`, `apagarSessao`, `guardarCodigo`, `conferirCodigo`, `contarTentativas`, `registrarTentativas` e `faxinar`;
  - os reexports de `clientes-no-banco.ts`: `COLUNAS_DO_CLIENTE`, `clienteDaLinha` e `LinhaDoCliente`.

- [ ] **Passo 1: escreva os testes**

`src/lib/api/acesso-no-banco.test.ts`:

````ts
import { describe, expect, it } from 'vitest';
import { CLIENTE_VALIDO } from '../clientes/teste-clientes';
import {
  apagarSessao,
  clienteDaSessao,
  conferirCodigo,
  contarTentativas,
  DURACAO_DA_SESSAO_MS,
  faxinar,
  guardarCodigo,
  guardarSessao,
  iguaisEmTempoConstante,
  registrarTentativas,
  VALIDADE_DO_CODIGO_MS,
} from './acesso-no-banco';
import { prepararBanco } from './banco';
import { apagarCliente, inserirCliente, mudarSituacao } from './clientes-no-banco';
import { criarD1Falso } from './teste-d1';

const AGORA = Date.UTC(2026, 9, 25, 15, 0, 0);
const EMAIL = 'compras@boavista.com.br';

async function comCliente(situacao: 'ativo' | 'pendente' = 'ativo') {
  const db = criarD1Falso();
  await prepararBanco(db);
  const cliente = await inserirCliente(db, { dados: CLIENTE_VALIDO, situacao, categoria: situacao === 'ativo' ? 'lojista' : null, emailConfirmado: false, agora: AGORA });
  return { db, cliente };
}

describe('sessões do cliente', () => {
  it('a sessão leva ao cliente ativo até vencer, 6 meses depois da entrada', async () => {
    const { db, cliente } = await comCliente();
    await guardarSessao(db, 'hash-1', cliente.id, AGORA);
    expect((await clienteDaSessao(db, 'hash-1', AGORA + 1000))?.id).toBe(cliente.id);
    expect(await clienteDaSessao(db, 'hash-1', AGORA + DURACAO_DA_SESSAO_MS - 1)).not.toBeNull();
    expect(await clienteDaSessao(db, 'hash-1', AGORA + DURACAO_DA_SESSAO_MS)).toBeNull();
    expect(await clienteDaSessao(db, 'outro-hash', AGORA)).toBeNull();
    expect(DURACAO_DA_SESSAO_MS).toBe(183 * 24 * 60 * 60 * 1000);
  });

  it('bloquear o cliente apaga as sessões dele na hora; desbloquear não as traz de volta', async () => {
    const { db, cliente } = await comCliente();
    await guardarSessao(db, 'hash-1', cliente.id, AGORA);
    await mudarSituacao(db, cliente.id, 'ativo', 'bloqueado', null, AGORA);
    expect(db.ler('SELECT * FROM sessoes')).toEqual([]);
    await mudarSituacao(db, cliente.id, 'bloqueado', 'ativo', null, AGORA);
    expect(await clienteDaSessao(db, 'hash-1', AGORA)).toBeNull();
  });

  it('bloquear sem sucesso (o cliente já mudou) não derruba ninguém', async () => {
    const { db, cliente } = await comCliente();
    await guardarSessao(db, 'hash-1', cliente.id, AGORA);
    expect(await mudarSituacao(db, cliente.id, 'pendente', 'bloqueado', null, AGORA)).toBeNull();
    expect(await clienteDaSessao(db, 'hash-1', AGORA)).not.toBeNull();
  });

  it('excluir o cliente apaga as sessões e os códigos dele junto', async () => {
    const { db, cliente } = await comCliente();
    await guardarSessao(db, 'hash-1', cliente.id, AGORA);
    await guardarCodigo(db, EMAIL, 'entrar', 'hmac', AGORA);
    expect(await apagarCliente(db, cliente.id)).toBe(true);
    expect([db.ler('SELECT * FROM sessoes'), db.ler('SELECT * FROM codigos')]).toEqual([[], []]);
  });

  it('recusar um pedido que já virou cliente não apaga nada dele', async () => {
    const { db, cliente } = await comCliente();
    await guardarSessao(db, 'hash-1', cliente.id, AGORA);
    await guardarCodigo(db, EMAIL, 'entrar', 'hmac', AGORA);
    expect(await apagarCliente(db, cliente.id, 'pendente')).toBe(false);
    expect([db.ler('SELECT * FROM sessoes').length, db.ler('SELECT * FROM codigos').length]).toEqual([1, 1]);
  });

  it('a sessão de um pedido pendente não leva a nada, e sair apaga a sessão', async () => {
    const { db, cliente } = await comCliente('pendente');
    await guardarSessao(db, 'hash-1', cliente.id, AGORA);
    expect(await clienteDaSessao(db, 'hash-1', AGORA)).toBeNull();
    await apagarSessao(db, 'hash-1');
    expect(db.ler('SELECT * FROM sessoes')).toEqual([]);
  });
});

describe('códigos por e-mail', () => {
  it('o certo vale uma vez só; um código novo invalida o anterior', async () => {
    const { db } = await comCliente();
    await guardarCodigo(db, EMAIL, 'entrar', 'velho', AGORA);
    await guardarCodigo(db, EMAIL, 'entrar', 'novo', AGORA);
    expect(await conferirCodigo(db, EMAIL, 'entrar', 'velho', AGORA)).toBe('errado');
    expect(await conferirCodigo(db, EMAIL, 'entrar', 'novo', AGORA)).toBe('certo');
    expect(await conferirCodigo(db, EMAIL, 'entrar', 'novo', AGORA)).toBe('inexistente');
  });

  it('a quinta tentativa errada esgota o código: nem o certo vale mais', async () => {
    const { db } = await comCliente();
    await guardarCodigo(db, EMAIL, 'entrar', 'certo', AGORA);
    const resultados = [];
    for (let i = 0; i < 5; i++) resultados.push(await conferirCodigo(db, EMAIL, 'entrar', 'errado', AGORA));
    expect(resultados).toEqual(['errado', 'errado', 'errado', 'errado', 'esgotado']);
    expect(await conferirCodigo(db, EMAIL, 'entrar', 'certo', AGORA)).toBe('inexistente');
  });

  it('vale 30 minutos; e o código de entrar não serve para o cadastro', async () => {
    const { db } = await comCliente();
    await guardarCodigo(db, EMAIL, 'entrar', 'x', AGORA);
    expect(await conferirCodigo(db, EMAIL, 'cadastro', 'x', AGORA)).toBe('inexistente');
    expect(await conferirCodigo(db, EMAIL, 'entrar', 'x', AGORA + VALIDADE_DO_CODIGO_MS)).toBe('inexistente');
    expect(db.ler('SELECT * FROM codigos')).toEqual([]);
    expect(VALIDADE_DO_CODIGO_MS).toBe(30 * 60 * 1000);
  });

  it('a comparação não para no primeiro caractere diferente, e tamanhos diferentes nunca são iguais', () => {
    expect(iguaisEmTempoConstante('abc', 'abc')).toBe(true);
    expect(iguaisEmTempoConstante('abc', 'abd')).toBe(false);
    expect(iguaisEmTempoConstante('abc', 'ab')).toBe(false);
    expect(iguaisEmTempoConstante('', '')).toBe(true);
  });
});

describe('tentativas e faxina', () => {
  it('conta as tentativas de uma chave dentro da janela', async () => {
    const { db } = await comCliente();
    await registrarTentativas(db, ['codigo-ip:1.2.3.4', 'codigo-email:a@b.com'], AGORA);
    await registrarTentativas(db, ['codigo-ip:1.2.3.4'], AGORA + 1000);
    expect(await contarTentativas(db, 'codigo-ip:1.2.3.4', AGORA - 1)).toBe(2);
    expect(await contarTentativas(db, 'codigo-ip:1.2.3.4', AGORA)).toBe(1);
    expect(await contarTentativas(db, 'codigo-ip:9.9.9.9', 0)).toBe(0);
  });

  it('a faxina apaga códigos e sessões vencidos e tentativas de mais de um dia, e deixa o resto', async () => {
    const { db, cliente } = await comCliente();
    await guardarSessao(db, 'velha', cliente.id, AGORA - DURACAO_DA_SESSAO_MS);
    await guardarSessao(db, 'nova', cliente.id, AGORA);
    await guardarCodigo(db, 'velho@x.com', 'entrar', 'x', AGORA - VALIDADE_DO_CODIGO_MS);
    await guardarCodigo(db, EMAIL, 'entrar', 'x', AGORA);
    await registrarTentativas(db, ['velha'], AGORA - 25 * 60 * 60 * 1000);
    await registrarTentativas(db, ['nova'], AGORA);
    await faxinar(db, AGORA);
    expect(db.ler<{ hash: string }>('SELECT hash FROM sessoes').map((s) => s.hash)).toEqual(['nova']);
    expect(db.ler<{ email: string }>('SELECT email FROM codigos').map((c) => c.email)).toEqual([EMAIL]);
    expect(db.ler<{ chave: string }>('SELECT chave FROM tentativas').map((t) => t.chave)).toEqual(['nova']);
  });
});
````

````diff
diff --git a/src/lib/api/banco.test.ts b/src/lib/api/banco.test.ts
index b66c3f2..b0456a5 100644
--- a/src/lib/api/banco.test.ts
+++ b/src/lib/api/banco.test.ts
@@ -1,3 +1,4 @@
+import { createHash } from 'node:crypto';
 import { describe, expect, it } from 'vitest';
 import { MIGRACOES, prepararBanco } from './banco';
 import { criarD1Falso } from './teste-d1';
@@ -24,13 +25,13 @@ describe('prepararBanco', () => {
     expect(db.consultas()).toBe(depois);
     await prepararBanco(db.outraConexao());
     expect(db.consultas()).toBe(depois + 2);
-    expect(versoes(db)).toEqual([1]);
+    expect(versoes(db)).toEqual([1, 2]);
   });
 
   it('duas requisições ao mesmo tempo num banco vazio: as duas seguem, e a versão é aplicada uma vez só', async () => {
     const db = criarD1Falso();
     await Promise.all([prepararBanco(db), prepararBanco(db.outraConexao())]);
-    expect(versoes(db)).toEqual([1]);
+    expect(versoes(db)).toEqual([1, 2]);
   });
 
   it('a tabela de clientes recusa situação desconhecida, categoria desconhecida, cliente aprovado sem categoria e e-mail repetido', async () => {
@@ -51,4 +52,20 @@ describe('prepararBanco', () => {
     await db.prepare('DELETE FROM clientes WHERE id = 1').run();
     expect((await db.prepare(inserir('ativo', 'lojista')).run()).meta.last_row_id).toBe(2);
   });
+
+  it('a versão 1, que já foi ao ar na 8b1, nunca muda (uma mudança no esquema entra como versão nova)', () => {
+    expect(createHash('sha256').update(MIGRACOES[0].join('\n')).digest('hex')).toBe('607920277114c6c09da236d78f386cba919808af69c75a5bfb2af8c543278bac');
+  });
+
+  it('a versão 2 cria as sessões, os códigos e as tentativas, e cada código é um só por e-mail e finalidade', async () => {
+    const db = criarD1Falso();
+    await prepararBanco(db);
+    const tabelas = db.ler<{ name: string }>("SELECT name FROM sqlite_master WHERE type = 'table' ORDER BY name").map((t) => t.name);
+    expect(tabelas).toEqual(expect.arrayContaining(['clientes', 'codigos', 'esquema', 'sessoes', 'tentativas']));
+    const codigo = (finalidade: string) => db.prepare('INSERT INTO codigos (email, finalidade, hmac, expira_em) VALUES (?, ?, ?, ?)').bind('a@b.com', finalidade, 'x', 1).run();
+    await codigo('entrar');
+    await codigo('cadastro');
+    await expect(codigo('entrar')).rejects.toThrow('UNIQUE');
+    await expect(codigo('outra')).rejects.toThrow('CHECK');
+  });
 });
````

- [ ] **Passo 2: rode e veja falhar**

```bash
npx vitest run src/lib/api/acesso-no-banco.test.ts src/lib/api/banco.test.ts
```

Esperado: `Test Files  2 failed (2)` e `Tests  3 failed | 4 passed (7)`: `acesso-no-banco.test.ts` não carrega (`Cannot find module './acesso-no-banco'`), e os 3 testes de `banco.test.ts` que esperam a versão 2 falham.

- [ ] **Passo 3: a versão 2, o SQL do acesso e o painel derrubando as sessões**

````diff
diff --git a/src/lib/api/banco.ts b/src/lib/api/banco.ts
index 61fd4f0..0e365d1 100644
--- a/src/lib/api/banco.ts
+++ b/src/lib/api/banco.ts
@@ -31,6 +31,30 @@ export const MIGRACOES: readonly (readonly string[])[] = [
       CHECK (situacao = 'pendente' OR categoria IS NOT NULL)
     )`,
   ],
+  // Versão 2 (fase 8b2): as sessões do cliente (só o hash do token), os códigos por e-mail (só o HMAC) e as tentativas que
+  // os limites contra abuso contam (spec da fase 8, §7.3, §7.4, §7.6 e §9).
+  [
+    `CREATE TABLE sessoes (
+      hash TEXT PRIMARY KEY,
+      cliente_id INTEGER NOT NULL REFERENCES clientes (id) ON DELETE CASCADE,
+      criada_em INTEGER NOT NULL,
+      expira_em INTEGER NOT NULL
+    )`,
+    'CREATE INDEX sessoes_por_cliente ON sessoes (cliente_id)',
+    `CREATE TABLE codigos (
+      email TEXT NOT NULL,
+      finalidade TEXT NOT NULL CHECK (finalidade IN ('entrar', 'cadastro')),
+      hmac TEXT NOT NULL,
+      tentativas INTEGER NOT NULL DEFAULT 0,
+      expira_em INTEGER NOT NULL,
+      PRIMARY KEY (email, finalidade)
+    )`,
+    `CREATE TABLE tentativas (
+      chave TEXT NOT NULL,
+      instante INTEGER NOT NULL
+    )`,
+    'CREATE INDEX tentativas_por_chave ON tentativas (chave, instante)',
+  ],
 ];
 
 /** Os bancos já conferidos nesta instância da Function: a conferência custa duas consultas, e só a primeira requisição paga. */
````

````diff
diff --git a/src/lib/api/clientes-no-banco.ts b/src/lib/api/clientes-no-banco.ts
index 0a6db72..250a56e 100644
--- a/src/lib/api/clientes-no-banco.ts
+++ b/src/lib/api/clientes-no-banco.ts
@@ -127,7 +127,8 @@ export async function alterarCliente(db: BancoD1, id: number, dadosNovos: DadosD
 
 /**
  * Muda a situação só se ela ainda for `de` (aprovar só um pendente, bloquear só um ativo...); a categoria, quando vem,
- * entra junto. `null` quando nada mudou: o cliente sumiu ou já mudou de situação em outra aba.
+ * entra junto. `null` quando nada mudou: o cliente sumiu ou já mudou de situação em outra aba. Bloquear derruba na hora as
+ * sessões abertas do cliente (spec da fase 8, §7.4), na mesma transação.
  */
 export async function mudarSituacao(
   db: BancoD1,
@@ -137,18 +138,27 @@ export async function mudarSituacao(
   categoria: CategoriaDePreco | null,
   agora: number,
 ): Promise<ClienteDoPainel | null> {
-  const r = await db
-    .prepare('UPDATE clientes SET situacao = ?, categoria = coalesce(?, categoria), alterado_em = max(?, alterado_em + 1) WHERE id = ? AND situacao = ?')
-    .bind(para, categoria, agora, id, de)
-    .run();
+  const [r] = await db.batch([
+    db
+      .prepare('UPDATE clientes SET situacao = ?, categoria = coalesce(?, categoria), alterado_em = max(?, alterado_em + 1) WHERE id = ? AND situacao = ?')
+      .bind(para, categoria, agora, id, de),
+    db.prepare("DELETE FROM sessoes WHERE cliente_id = ?1 AND EXISTS (SELECT 1 FROM clientes WHERE id = ?1 AND situacao = 'bloqueado')").bind(id),
+  ]);
   return r.meta.changes > 0 ? obterCliente(db, id) : null;
 }
 
 /**
- * Apaga o cliente na hora (spec da fase 8, §7.9); com `situacao`, só se ele ainda estiver nela (recusar só apaga um pedido
- * que continua pendente). `false` quando nada foi apagado.
+ * Apaga o cliente na hora, com as sessões e os códigos dele, numa transação (spec da fase 8, §7.9); com `situacao`, só se ele
+ * ainda estiver nela (recusar só apaga um pedido que continua pendente). `false` quando nada foi apagado.
  */
 export async function apagarCliente(db: BancoD1, id: number, situacao: SituacaoDoCliente | null = null): Promise<boolean> {
-  const r = await db.prepare('DELETE FROM clientes WHERE id = ?1 AND (?2 IS NULL OR situacao = ?2)').bind(id, situacao).run();
-  return r.meta.changes > 0;
+  const desteCliente = 'SELECT {coluna} FROM clientes WHERE id = ?1 AND (?2 IS NULL OR situacao = ?2)';
+  const resultados = await db.batch([
+    db.prepare(`DELETE FROM sessoes WHERE cliente_id IN (${desteCliente.replace('{coluna}', 'id')})`).bind(id, situacao),
+    db.prepare(`DELETE FROM codigos WHERE email IN (${desteCliente.replace('{coluna}', 'email')})`).bind(id, situacao),
+    db.prepare('DELETE FROM clientes WHERE id = ?1 AND (?2 IS NULL OR situacao = ?2)').bind(id, situacao),
+  ]);
+  return resultados[2].meta.changes > 0;
 }
+
+export { COLUNAS as COLUNAS_DO_CLIENTE, deLinha as clienteDaLinha, type Linha as LinhaDoCliente };
````

`src/lib/api/acesso-no-banco.ts`:

````ts
import type { BancoD1 } from './ambiente';
import { clienteDaLinha, COLUNAS_DO_CLIENTE, type LinhaDoCliente } from './clientes-no-banco';
import type { ClienteDoPainel } from './tipos';

/** A sessão dura 6 meses a partir da entrada, sem renovar sozinha (spec da fase 8, §7.4). O Chrome aceita cookies de até 400 dias. */
export const DURACAO_DA_SESSAO_MS = 183 * 24 * 60 * 60 * 1000;
/** O código vale 30 minutos e aceita 5 tentativas (spec §7.3). */
export const VALIDADE_DO_CODIGO_MS = 30 * 60 * 1000;
export const MAXIMO_DE_TENTATIVAS_DO_CODIGO = 5;
/** As tentativas contadas pelos limites contra abuso ficam um dia no banco (o maior limite é por dia). */
const GUARDA_DAS_TENTATIVAS_MS = 24 * 60 * 60 * 1000;

export type FinalidadeDoCodigo = 'entrar' | 'cadastro';
export type ConferenciaDoCodigo = 'certo' | 'errado' | 'esgotado' | 'inexistente';

/** Compara dois textos sem parar no primeiro caractere diferente: o tempo da resposta não diz quanto do código acertou. */
export function iguaisEmTempoConstante(a: string, b: string): boolean {
  let diferenca = a.length ^ b.length;
  for (let i = 0; i < Math.max(a.length, b.length); i++) diferenca |= (a.charCodeAt(i) || 0) ^ (b.charCodeAt(i) || 0);
  return diferenca === 0;
}

/** Guarda a sessão nova pelo hash do token: o token em si só existe no cookie do cliente. */
export async function guardarSessao(db: BancoD1, hash: string, clienteId: number, agora: number): Promise<void> {
  await db.prepare('INSERT INTO sessoes (hash, cliente_id, criada_em, expira_em) VALUES (?, ?, ?, ?)').bind(hash, clienteId, agora, agora + DURACAO_DA_SESSAO_MS).run();
}

/**
 * O cliente da sessão, consultado a cada chamada (spec §7.4): sessão vencida, cliente bloqueado, pendente ou excluído dão
 * `null` na hora.
 */
export async function clienteDaSessao(db: BancoD1, hash: string, agora: number): Promise<ClienteDoPainel | null> {
  const colunas = COLUNAS_DO_CLIENTE.split(', ').map((c) => `clientes.${c}`).join(', ');
  const linha = await db
    .prepare(`SELECT ${colunas} FROM sessoes JOIN clientes ON clientes.id = sessoes.cliente_id WHERE sessoes.hash = ? AND sessoes.expira_em > ? AND clientes.situacao = 'ativo'`)
    .bind(hash, agora)
    .first<LinhaDoCliente>();
  return linha ? clienteDaLinha(linha) : null;
}

export async function apagarSessao(db: BancoD1, hash: string): Promise<void> {
  await db.prepare('DELETE FROM sessoes WHERE hash = ?').bind(hash).run();
}

/** Um código novo para o e-mail e a finalidade: o anterior deixa de valer (spec §7.3), e as tentativas recomeçam. */
export async function guardarCodigo(db: BancoD1, email: string, finalidade: FinalidadeDoCodigo, hmac: string, agora: number): Promise<void> {
  await db
    .prepare('INSERT OR REPLACE INTO codigos (email, finalidade, hmac, tentativas, expira_em) VALUES (?, ?, ?, 0, ?)')
    .bind(email, finalidade, hmac, agora + VALIDADE_DO_CODIGO_MS)
    .run();
}

/**
 * Confere o HMAC do código digitado. Certo apaga o código (ele vale uma vez só). Errado conta uma tentativa; a quinta errada
 * apaga o código, e é preciso pedir outro. Vencido ou nunca pedido é "inexistente".
 */
export async function conferirCodigo(db: BancoD1, email: string, finalidade: FinalidadeDoCodigo, hmac: string, agora: number): Promise<ConferenciaDoCodigo> {
  const linha = await db
    .prepare('SELECT hmac, tentativas, expira_em FROM codigos WHERE email = ? AND finalidade = ?')
    .bind(email, finalidade)
    .first<{ hmac: string; tentativas: number; expira_em: number }>();
  const apagar = () => db.prepare('DELETE FROM codigos WHERE email = ? AND finalidade = ?').bind(email, finalidade).run();
  if (!linha || linha.expira_em <= agora) {
    if (linha) await apagar();
    return 'inexistente';
  }
  if (linha.tentativas >= MAXIMO_DE_TENTATIVAS_DO_CODIGO) {
    await apagar();
    return 'esgotado';
  }
  if (iguaisEmTempoConstante(linha.hmac, hmac)) {
    await apagar();
    return 'certo';
  }
  if (linha.tentativas + 1 >= MAXIMO_DE_TENTATIVAS_DO_CODIGO) {
    await apagar();
    return 'esgotado';
  }
  await db.prepare('UPDATE codigos SET tentativas = tentativas + 1 WHERE email = ? AND finalidade = ?').bind(email, finalidade).run();
  return 'errado';
}

/** Quantas vezes a chave (por exemplo `codigo-ip:<ip>`) apareceu desde o instante dado. */
export async function contarTentativas(db: BancoD1, chave: string, desde: number): Promise<number> {
  return (await db.prepare('SELECT count(*) AS n FROM tentativas WHERE chave = ? AND instante > ?').bind(chave, desde).first<{ n: number }>())?.n ?? 0;
}

export async function registrarTentativas(db: BancoD1, chaves: string[], agora: number): Promise<void> {
  if (chaves.length === 0) return;
  await db.batch(chaves.map((chave) => db.prepare('INSERT INTO tentativas (chave, instante) VALUES (?, ?)').bind(chave, agora)));
}

/** Apaga, aos poucos, o que venceu: códigos, sessões e tentativas antigas (spec §7.9). Roda junto dos pedidos de código. */
export async function faxinar(db: BancoD1, agora: number): Promise<void> {
  await db.batch([
    db.prepare('DELETE FROM codigos WHERE expira_em <= ?').bind(agora),
    db.prepare('DELETE FROM sessoes WHERE expira_em <= ?').bind(agora),
    db.prepare('DELETE FROM tentativas WHERE instante <= ?').bind(agora - GUARDA_DAS_TENTATIVAS_MS),
  ]);
}
````

- [ ] **Passo 4: rode e veja passar**

```bash
npx vitest run src/lib/api/acesso-no-banco.test.ts src/lib/api/banco.test.ts
npx tsc --noEmit
```

Esperado: `Test Files  2 passed (2)` e `Tests  19 passed (19)`; `tsc` sem saída.

- [ ] **Passo 5: commit**

```bash
git add src/lib/api
git commit -m "feat: versão 2 do banco dos clientes (sessões, códigos e tentativas), e bloquear ou excluir derruba as sessões do cliente"
```

---

### Task 2: os segredos do acesso, a verificação contra robôs e os e-mails novos

**`acesso.ts`:**
- `sortearCodigo` sorteia o código de 6 números sem viés (descarta o sorteio acima do último milhão inteiro de 32 bits);
- `hmacDoCodigo` amarra o código ao e-mail e à finalidade;
- `novoTokenDeSessao` gera o token (32 bytes), e `hashDoToken` dá o hash que fica no banco.

**`turnstile.ts`:** confere o token no `siteverify` da Cloudflare. Token ausente ou estranho nem vai para a rede, e uma falha dá "não".

**A chave de teste:** o Turnstile de mentira dos testes e do painel local aceita só o token `turnstile-ok`. A página entrega esse token quando a chave pública é `teste-local` (`src/lib/clientes/turnstile.ts`).

**Os três e-mails novos:**
- código de acesso: "Seu código de acesso: 482 913";
- código do cadastro, com "Olá." (o nome ainda não chegou ao servidor);
- "Novo pedido de cadastro", que vai para o e-mail da loja.

**Ambiente:**
- o `Ambiente` ganha `CLIENTE_SEGREDO` e `TURNSTILE_SECRET`;
- o ambiente de teste e o painel local ganham o Turnstile de mentira e os dois segredos.

**Arquivos:**
- Modificar: `src/lib/api/ambiente.ts`, `src/lib/api/emails-de-clientes.ts`, `src/lib/api/teste-api.ts`, `scripts/painel/servidor.ts`
- Criar: `src/lib/api/acesso.ts`, `src/lib/api/turnstile.ts`, `src/lib/api/teste-turnstile.ts`, `src/lib/clientes/turnstile.ts`
- Testes: criar `src/lib/api/acesso.test.ts` e `src/lib/api/turnstile.test.ts`; modificar `src/lib/api/emails-de-clientes.test.ts`

**Interfaces:**
- Produz:
  - em `acesso.ts`: `sortearCodigo()`, `formatarCodigo(c)`, `lerCodigoDigitado(v): string | null`, `hmacDoCodigo(segredo, finalidade, email, codigo)`, `novoTokenDeSessao()` e `hashDoToken(token)`;
  - em `turnstile.ts`: `URL_DO_TURNSTILE` e `conferirTurnstile(deps, token, ip): Promise<boolean>`;
  - em `src/lib/clientes/turnstile.ts`: `CHAVE_DO_TURNSTILE_DE_TESTE` e `TOKEN_DO_TURNSTILE_DE_TESTE`;
  - em `teste-turnstile.ts`: `criarTurnstileFalso(segredo)`, com `fetch` e `verificacoes()`;
  - em `teste-api.ts`: `SEGREDO_DO_CLIENTE_DE_TESTE` e `SEGREDO_DO_TURNSTILE_DE_TESTE`; `criarAmbienteComGithub` devolve também `turnstile`;
  - os e-mails `emailDoCodigoDeAcesso(cliente, codigo, ctx)`, `emailDoCodigoDoCadastro(email, codigo, ctx)` e `emailDeNovoPedido(cliente, ctx)`.

- [ ] **Passo 1: escreva os testes**

`src/lib/api/acesso.test.ts`:

````ts
import { describe, expect, it, vi } from 'vitest';
import { formatarCodigo, hashDoToken, hmacDoCodigo, lerCodigoDigitado, novoTokenDeSessao, sortearCodigo } from './acesso';

describe('o código de 6 números', () => {
  it('sai sempre com 6 números, com os zeros da frente', () => {
    for (let i = 0; i < 200; i++) expect(sortearCodigo()).toMatch(/^\d{6}$/);
    const sorteio = vi.spyOn(crypto, 'getRandomValues').mockImplementation((alvo) => {
      (alvo as Uint32Array)[0] = 42;
      return alvo;
    });
    expect(sortearCodigo()).toBe('000042');
    sorteio.mockRestore();
  });

  it('descarta o sorteio que daria viés (acima do último milhão inteiro de 32 bits) e sorteia de novo', () => {
    const valores = [2 ** 32 - 1, 7];
    const sorteio = vi.spyOn(crypto, 'getRandomValues').mockImplementation((alvo) => {
      (alvo as Uint32Array)[0] = valores.shift()!;
      return alvo;
    });
    expect(sortearCodigo()).toBe('000007');
    expect(sorteio).toHaveBeenCalledTimes(2);
    sorteio.mockRestore();
  });

  it('aparece como "482 913" e é lido do jeito que a pessoa digita ou cola', () => {
    expect(formatarCodigo('482913')).toBe('482 913');
    for (const digitado of ['482913', '482 913', ' 482-913 ', '482.913']) expect(lerCodigoDigitado(digitado)).toBe('482913');
    for (const errado of ['48291', '4829134', 'abcdef', '', 482913, null, '4'.repeat(30)]) expect(lerCodigoDigitado(errado)).toBeNull();
  });

  it('o HMAC depende do segredo, da finalidade, do e-mail e do número', async () => {
    const base = await hmacDoCodigo('segredo', 'entrar', 'a@b.com', '123456');
    expect(base).toMatch(/^[0-9a-f]{64}$/);
    expect(await hmacDoCodigo('segredo', 'entrar', 'a@b.com', '123456')).toBe(base);
    for (const outro of [
      await hmacDoCodigo('outro', 'entrar', 'a@b.com', '123456'),
      await hmacDoCodigo('segredo', 'cadastro', 'a@b.com', '123456'),
      await hmacDoCodigo('segredo', 'entrar', 'c@d.com', '123456'),
      await hmacDoCodigo('segredo', 'entrar', 'a@b.com', '123457'),
    ])
      expect(outro).not.toBe(base);
  });
});

describe('o token da sessão', () => {
  it('tem 32 bytes aleatórios em Base64 de URL, e o banco guarda só o hash', async () => {
    const token = novoTokenDeSessao();
    expect(token).toMatch(/^[A-Za-z0-9_-]{43}$/);
    expect(novoTokenDeSessao()).not.toBe(token);
    const hash = await hashDoToken(token);
    expect(hash).toMatch(/^[0-9a-f]{64}$/);
    expect(hash).not.toContain(token);
    expect(await hashDoToken(token)).toBe(hash);
  });
});
````

`src/lib/api/turnstile.test.ts`:

````ts
import { afterEach, describe, expect, it, vi } from 'vitest';
import { TOKEN_DO_TURNSTILE_DE_TESTE } from '../clientes/turnstile';
import { criarAmbienteComGithub, criarAmbienteDeTeste } from './teste-api';
import { conferirTurnstile, URL_DO_TURNSTILE } from './turnstile';

describe('conferirTurnstile', () => {
  afterEach(() => vi.restoreAllMocks());

  it('pergunta à Cloudflare com o segredo, o token e o IP, e aceita só o "success: true"', async () => {
    const corpos: string[] = [];
    const amb = await criarAmbienteDeTeste({ TURNSTILE_SECRET: 'segredo' }, async (url, init) => {
      expect(url).toBe(URL_DO_TURNSTILE);
      corpos.push(String(init?.body));
      return Response.json({ success: corpos.length === 1 });
    });
    expect(await conferirTurnstile(amb.deps, 'token-1', '1.2.3.4')).toBe(true);
    expect(await conferirTurnstile(amb.deps, 'token-2', '1.2.3.4')).toBe(false);
    expect(Object.fromEntries(new URLSearchParams(corpos[0]))).toEqual({ secret: 'segredo', response: 'token-1', remoteip: '1.2.3.4' });
  });

  it('sem segredo, sem token ou com token estranho, diz "não" sem ir à rede', async () => {
    const rede = vi.fn();
    const comSegredo = await criarAmbienteDeTeste({ TURNSTILE_SECRET: 'segredo' }, rede);
    for (const token of [undefined, '', 42, 'x'.repeat(2049)]) expect(await conferirTurnstile(comSegredo.deps, token, '1.2.3.4')).toBe(false);
    const semSegredo = await criarAmbienteDeTeste({}, rede);
    expect(await conferirTurnstile(semSegredo.deps, 'token', '1.2.3.4')).toBe(false);
    expect(rede).not.toHaveBeenCalled();
  });

  it('com a Cloudflare fora do ar, diz "não" e o registro de erro leva só o motivo', async () => {
    const erros = vi.spyOn(console, 'error').mockImplementation(() => {});
    const caiu = await criarAmbienteDeTeste({ TURNSTILE_SECRET: 's' }, () => Promise.reject(new TypeError('fetch failed')));
    expect(await conferirTurnstile(caiu.deps, 'token', '1.2.3.4')).toBe(false);
    const recusou = await criarAmbienteDeTeste({ TURNSTILE_SECRET: 's' }, async () => new Response('erro', { status: 500 }));
    expect(await conferirTurnstile(recusou.deps, 'token', '1.2.3.4')).toBe(false);
    expect(erros.mock.calls.map((c) => String(c[0]))).toEqual(['Turnstile: TypeError.', 'Turnstile: a Cloudflare respondeu 500.']);
  });

  it('o Turnstile de mentira dos testes aceita só o token da página de teste', async () => {
    const { deps, turnstile } = await criarAmbienteComGithub();
    expect(await conferirTurnstile(deps, TOKEN_DO_TURNSTILE_DE_TESTE, '1.2.3.4')).toBe(true);
    expect(await conferirTurnstile(deps, 'outro', '1.2.3.4')).toBe(false);
    expect(turnstile.verificacoes()).toBe(2);
  });
});
````

````diff
diff --git a/src/lib/api/emails-de-clientes.test.ts b/src/lib/api/emails-de-clientes.test.ts
index 094d3da..b1b9a1b 100644
--- a/src/lib/api/emails-de-clientes.test.ts
+++ b/src/lib/api/emails-de-clientes.test.ts
@@ -2,7 +2,7 @@ import { describe, expect, it } from 'vitest';
 import { normalizarDadosDoCliente } from '../clientes/dados';
 import { CLIENTE_VALIDO } from '../clientes/teste-clientes';
 import { formatarWhatsapp } from '../pedido/whatsapp';
-import { emailDeAprovacao, emailDeBoasVindas, emailDeRecusa, escaparHtml } from './emails-de-clientes';
+import { emailDeAprovacao, emailDeBoasVindas, emailDeNovoPedido, emailDeRecusa, emailDoCodigoDeAcesso, emailDoCodigoDoCadastro, escaparHtml } from './emails-de-clientes';
 import { LOJA_DE_TESTE } from './teste-api';
 
 const CLIENTE = normalizarDadosDoCliente(CLIENTE_VALIDO);
@@ -57,4 +57,33 @@ describe('e-mails dos clientes', () => {
     expect(formatarWhatsapp('5549999998888')).toBe('(49) 99999-8888');
     expect(formatarWhatsapp('123')).toBe('123');
   });
+
+  it('código de acesso: o número no assunto e no texto, com a validade e o aviso para quem não pediu', () => {
+    const email = emailDoCodigoDeAcesso(CLIENTE, '482913', CONTEXTO);
+    expect([email.para, email.assunto]).toEqual(['compras@boavista.com.br', 'Seu código de acesso: 482 913']);
+    expect(email.texto).toBe(
+      [
+        'Olá, Maria Souza.',
+        'Use este código para entrar no catálogo online da Loja de Teste: 482 913',
+        'Ele vale por 30 minutos e só serve uma vez.',
+        'Se não foi você que pediu, ignore este e-mail: sem o código, ninguém faz nada com o seu e-mail.',
+        ASSINATURA,
+      ].join('\n\n') + '\n',
+    );
+    expect(email.html).not.toContain('<a ');
+  });
+
+  it('código do cadastro: só com o e-mail (o resto do formulário ainda está no navegador), sem nome na saudação', () => {
+    const email = emailDoCodigoDoCadastro('novo@cliente.com.br', '007300', CONTEXTO);
+    expect([email.para, email.assunto]).toEqual(['novo@cliente.com.br', 'Código para confirmar o cadastro: 007 300']);
+    expect(email.texto.startsWith('Olá.\n\nPara confirmar o pedido de cadastro no catálogo online da Loja de Teste, digite este código na página do cadastro: 007 300')).toBe(true);
+  });
+
+  it('novo pedido: vai para o e-mail da loja, com o nome, a cidade, o e-mail do cliente e o link para a tela Clientes', () => {
+    const email = emailDeNovoPedido(CLIENTE, CONTEXTO);
+    expect([email.para, email.assunto]).toEqual(['loja@loja.test', 'Novo pedido de cadastro: Agropecuária Boa Vista Ltda']);
+    expect(email.texto).toContain('Agropecuária Boa Vista Ltda (Capinzal/SC) pediu cadastro no catálogo online, com o e-mail compras@boavista.com.br já confirmado.');
+    expect(email.texto).toContain('Abrir a tela Clientes: https://catalogo.test/admin/clientes');
+    expect(emailDeNovoPedido({ ...CLIENTE, razaoSocial: '<b>Loja</b>' }, CONTEXTO).html).not.toContain('<b>Loja</b>');
+  });
 });
````

- [ ] **Passo 2: rode e veja falhar**

```bash
npx vitest run src/lib/api/acesso.test.ts src/lib/api/emails-de-clientes.test.ts src/lib/api/turnstile.test.ts
```

Esperado: `Test Files  3 failed (3)` e `Tests  3 failed | 5 passed (8)`: `acesso.test.ts` e `turnstile.test.ts` não carregam, e os 3 testes dos e-mails novos falham.

- [ ] **Passo 3: os segredos, a verificação, os e-mails e o ambiente**

`src/lib/clientes/turnstile.ts`:

````ts
/**
 * A chave pública do Turnstile que liga o "Entrar" do site (spec da fase 8, §7.12). Esta chave de mentira só existe no build
 * dos testes e no painel local: com ela, a página não carrega o script da Cloudflare e entrega o token de mentira, que só o
 * Turnstile de mentira da API aceita. No ar, a chave é a de verdade, cadastrada pelo João na Cloudflare.
 */
export const CHAVE_DO_TURNSTILE_DE_TESTE = 'teste-local';
export const TOKEN_DO_TURNSTILE_DE_TESTE = 'turnstile-ok';
````

`src/lib/api/acesso.ts`:

````ts
import { paraBase64Url } from './base64';

/**
 * Os segredos do acesso do cliente (spec da fase 8, §7.3, §7.4 e §7.9): o código de 6 números, que fica guardado só como
 * HMAC (com o `CLIENTE_SEGREDO`), e o token da sessão, que fica guardado só como hash. Só `crypto.subtle`: roda nos Workers.
 */

const UM_MILHAO = 1_000_000;
/** O maior múltiplo de um milhão que cabe em 32 bits: sorteios acima dele são descartados, para nenhum código sair mais que outro. */
const LIMITE_SEM_VIES = 2 ** 32 - (2 ** 32 % UM_MILHAO);

/** Um código de 6 números, de "000000" a "999999". */
export function sortearCodigo(): string {
  const numero = new Uint32Array(1);
  do crypto.getRandomValues(numero);
  while (numero[0] >= LIMITE_SEM_VIES);
  return String(numero[0] % UM_MILHAO).padStart(6, '0');
}

/** "482913" → "482 913", como no assunto do e-mail. */
export function formatarCodigo(codigo: string): string {
  return `${codigo.slice(0, 3)} ${codigo.slice(3)}`;
}

/** O código como a pessoa digitou ou colou ("482 913", "482-913"): só os 6 números, ou `null`. */
export function lerCodigoDigitado(valor: unknown): string | null {
  if (typeof valor !== 'string' || valor.length > 20) return null;
  const numeros = valor.replace(/[\s.-]/g, '');
  return /^\d{6}$/.test(numeros) ? numeros : null;
}

const hex = (bytes: ArrayBuffer) => [...new Uint8Array(bytes)].map((b) => b.toString(16).padStart(2, '0')).join('');

/** O HMAC do código, amarrado ao e-mail e à finalidade: o mesmo número não vale para outro e-mail nem para outra tela. */
export async function hmacDoCodigo(segredo: string, finalidade: string, email: string, codigo: string): Promise<string> {
  const chave = await crypto.subtle.importKey('raw', new TextEncoder().encode(segredo), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return hex(await crypto.subtle.sign('HMAC', chave, new TextEncoder().encode(`${finalidade}:${email}:${codigo}`)));
}

/** O token da sessão: 32 bytes aleatórios, em Base64 de URL (vai no cookie). */
export function novoTokenDeSessao(): string {
  return paraBase64Url(crypto.getRandomValues(new Uint8Array(32)));
}

/** O banco guarda só o hash do token: quem lê o banco não consegue entrar como o cliente. */
export async function hashDoToken(token: string): Promise<string> {
  return hex(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(token)));
}
````

`src/lib/api/turnstile.ts`:

````ts
import type { Dependencias } from './ambiente';

export const URL_DO_TURNSTILE = 'https://challenges.cloudflare.com/turnstile/v0/siteverify';
const ESPERA_MAXIMA_MS = 10_000;

/**
 * Confere na Cloudflare o token do Turnstile que a página mandou (spec da fase 8, §7.1): só as telas que mandam e-mail pedem.
 * Token ausente ou estranho nem vai para a rede. Sem resposta da Cloudflare, dá "não", e o registro de erro leva só o motivo.
 */
export async function conferirTurnstile(deps: Dependencias, token: unknown, ip: string): Promise<boolean> {
  const segredo = deps.env.TURNSTILE_SECRET;
  if (!segredo || typeof token !== 'string' || token.length === 0 || token.length > 2048) return false;
  try {
    const resposta = await deps.fetch(URL_DO_TURNSTILE, {
      method: 'POST',
      headers: { 'content-type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({ secret: segredo, response: token, remoteip: ip }).toString(),
      signal: AbortSignal.timeout(ESPERA_MAXIMA_MS),
    });
    if (!resposta.ok) {
      console.error(`Turnstile: a Cloudflare respondeu ${resposta.status}.`);
      return false;
    }
    return ((await resposta.json()) as { success?: unknown }).success === true;
  } catch (e) {
    console.error(`Turnstile: ${e instanceof Error ? e.name : typeof e}.`);
    return false;
  }
}
````

`src/lib/api/teste-turnstile.ts`:

````ts
import { TOKEN_DO_TURNSTILE_DE_TESTE } from '../clientes/turnstile';
import { URL_DO_TURNSTILE } from './turnstile';

export type TurnstileFalso = {
  /** Faz o papel do `fetch` para a verificação do Turnstile. */
  fetch: (entrada: string, init?: RequestInit) => Promise<Response>;
  /** Quantas verificações chegaram. */
  verificacoes(): number;
};

/** O Turnstile de mentira (testes e painel local): com o segredo certo, aceita só o token de mentira da página de teste. */
export function criarTurnstileFalso(segredo: string): TurnstileFalso {
  let verificacoes = 0;
  return {
    async fetch(entrada, init) {
      if (entrada !== URL_DO_TURNSTILE || init?.method !== 'POST') throw new Error(`Turnstile de mentira: chamada inesperada ${init?.method} ${entrada}`);
      verificacoes += 1;
      const campos = new URLSearchParams(String(init.body));
      const certo = campos.get('secret') === segredo && campos.get('response') === TOKEN_DO_TURNSTILE_DE_TESTE;
      return Response.json(certo ? { success: true } : { success: false, 'error-codes': ['invalid-input-response'] });
    },
    verificacoes: () => verificacoes,
  };
}
````

````diff
diff --git a/src/lib/api/emails-de-clientes.ts b/src/lib/api/emails-de-clientes.ts
index d8b3843..072cfe4 100644
--- a/src/lib/api/emails-de-clientes.ts
+++ b/src/lib/api/emails-de-clientes.ts
@@ -1,12 +1,15 @@
 import { nomeDeExibicao, type DadosDoCliente } from '../clientes/dados';
 import { formatarWhatsapp } from '../pedido/whatsapp';
 import type { LojaDaApi } from './ambiente';
+import { formatarCodigo } from './acesso';
 import type { Email } from './email';
 
 /** O que todo e-mail precisa saber: a loja (assinatura) e o endereço do site, de onde saem os links. */
 export type ContextoDoEmail = { loja: LojaDaApi; origem: string };
 
 type Corpo = { assunto: string; paragrafos: string[]; botao?: { texto: string; caminho: string } };
+/** Para quem vai: o e-mail e o nome da saudação (vazio quando não se sabe, como no código do cadastro: "Olá."). */
+type Destinatario = Pick<DadosDoCliente, 'email' | 'contato'>;
 
 /** As cores da marca (as mesmas de `globals.css`), escritas no HTML: os programas de e-mail não leem folha de estilo. */
 const COR = { marinho: '#133163', amarelo: '#ffec17', papel: '#f4f1ea', tinta: '#15171c', cinza: '#5a5f6a' };
@@ -19,8 +22,8 @@ export function escaparHtml(texto: string): string {
  * Um e-mail em texto simples e numa versão HTML curta (spec da fase 8, §7.6): a faixa marinho com o nome da loja em amarelo
  * (sem imagem, que os programas de e-mail costumam bloquear), os parágrafos, o botão e a assinatura com os contatos.
  */
-function montar(cliente: DadosDoCliente, corpo: Corpo, { loja, origem }: ContextoDoEmail): Email {
-  const saudacao = `Olá, ${cliente.contato.trim()}.`;
+function montar(cliente: Destinatario, corpo: Corpo, { loja, origem }: ContextoDoEmail): Email {
+  const saudacao = cliente.contato.trim() ? `Olá, ${cliente.contato.trim()}.` : 'Olá.';
   const assinatura = `${loja.nome} · WhatsApp ${formatarWhatsapp(loja.whatsapp)} · ${loja.email}`;
   const link = corpo.botao ? `${origem}${corpo.botao.caminho}` : null;
   const texto = [saudacao, ...corpo.paragrafos, ...(corpo.botao && link ? [`${corpo.botao.texto}: ${link}`] : []), assinatura].join('\n\n') + '\n';
@@ -80,3 +83,47 @@ export function emailDeRecusa(cliente: DadosDoCliente, contexto: ContextoDoEmail
     contexto,
   );
 }
+
+const SE_NAO_FOI_VOCE = 'Se não foi você que pediu, ignore este e-mail: sem o código, ninguém faz nada com o seu e-mail.';
+
+/** O código para entrar (spec §7.3 e §7.6): "Seu código de acesso: 482 913". Só um cliente ativo recebe. */
+export function emailDoCodigoDeAcesso(cliente: DadosDoCliente, codigo: string, contexto: ContextoDoEmail): Email {
+  const numero = formatarCodigo(codigo);
+  return montar(
+    cliente,
+    {
+      assunto: `Seu código de acesso: ${numero}`,
+      paragrafos: [`Use este código para entrar no catálogo online da ${contexto.loja.nome}: ${numero}`, 'Ele vale por 30 minutos e só serve uma vez.', SE_NAO_FOI_VOCE],
+    },
+    contexto,
+  );
+}
+
+/** O código que confirma o e-mail de um pedido de cadastro (spec §7.2). Os dados do formulário ainda não chegaram ao servidor. */
+export function emailDoCodigoDoCadastro(email: string, codigo: string, contexto: ContextoDoEmail): Email {
+  const numero = formatarCodigo(codigo);
+  return montar(
+    { email, contato: '' },
+    {
+      assunto: `Código para confirmar o cadastro: ${numero}`,
+      paragrafos: [`Para confirmar o pedido de cadastro no catálogo online da ${contexto.loja.nome}, digite este código na página do cadastro: ${numero}`, 'Ele vale por 30 minutos.', SE_NAO_FOI_VOCE],
+    },
+    contexto,
+  );
+}
+
+/** O aviso para a loja (o e-mail de Configurações): um pedido de cadastro confirmado espera na tela Clientes. */
+export function emailDeNovoPedido(cliente: DadosDoCliente, contexto: ContextoDoEmail): Email {
+  return montar(
+    { email: contexto.loja.email, contato: '' },
+    {
+      assunto: `Novo pedido de cadastro: ${cliente.razaoSocial}`,
+      paragrafos: [
+        `${cliente.razaoSocial} (${cliente.cidade}/${cliente.uf}) pediu cadastro no catálogo online, com o e-mail ${cliente.email} já confirmado.`,
+        'Aprove como Lojista ou como Atacado, ou recuse, na tela Clientes do painel.',
+      ],
+      botao: { texto: 'Abrir a tela Clientes', caminho: '/admin/clientes' },
+    },
+    contexto,
+  );
+}
````

````diff
diff --git a/src/lib/api/ambiente.ts b/src/lib/api/ambiente.ts
index ec2df09..0900748 100644
--- a/src/lib/api/ambiente.ts
+++ b/src/lib/api/ambiente.ts
@@ -42,6 +42,10 @@ export type Ambiente = {
   DB?: BancoD1;
   /** A chave da API do Resend, que manda os e-mails dos clientes. Sem ela, os e-mails não saem e o painel avisa. */
   RESEND_API_KEY?: string;
+  /** 32 bytes aleatórios (fase 8b2): a chave do HMAC que guarda os códigos de 6 números sem guardar o número. */
+  CLIENTE_SEGREDO?: string;
+  /** A chave secreta do Turnstile, que confere a verificação contra robôs das telas que mandam e-mail (fase 8b2). */
+  TURNSTILE_SECRET?: string;
 };
 
 /** O que a API sabe da loja (Configurações do painel): o nome e os contatos que os e-mails dos clientes mostram. */
````

````diff
diff --git a/src/lib/api/teste-api.ts b/src/lib/api/teste-api.ts
index 2750785..cc15167 100644
--- a/src/lib/api/teste-api.ts
+++ b/src/lib/api/teste-api.ts
@@ -7,6 +7,8 @@ import { criarD1Falso, type D1Falso } from './teste-d1';
 import { criarResendFalso, type ResendFalso } from './teste-email';
 import { arquivosDeConteudo, criarGithubFalso, type ArquivosIniciais, type GithubFalso } from './teste-github';
 import { criarKvFalso, type KvFalso } from './teste-kv';
+import { criarTurnstileFalso, type TurnstileFalso } from './teste-turnstile';
+import { URL_DO_TURNSTILE } from './turnstile';
 
 /** Valores de mentira, só para os testes e para o servidor local. Nenhum é segredo de verdade. */
 export const ORIGEM_DE_TESTE = 'https://catalogo.test';
@@ -17,6 +19,8 @@ export const REPO_DE_TESTE = 'loja/catalogo';
 export const INSTANTE_INICIAL = Date.UTC(2026, 9, 2, 15, 0, 0);
 export const LOJA_DE_TESTE: LojaDaApi = { nome: 'Loja de Teste', email: 'loja@loja.test', whatsapp: '554935552636' };
 export const CHAVE_DO_RESEND_DE_TESTE = 'chave-do-resend-so-para-testes';
+export const SEGREDO_DO_CLIENTE_DE_TESTE = 'segredo-dos-codigos-so-para-testes-0123456789';
+export const SEGREDO_DO_TURNSTILE_DE_TESTE = 'segredo-do-turnstile-so-para-testes';
 
 export type AmbienteDeTeste = {
   deps: Dependencias;
@@ -98,19 +102,29 @@ export function arquivosDoRepositorioDeTeste(): ArquivosIniciais {
 }
 
 /**
- * Ambiente de teste ligado a um GitHub e a um Resend falsos, que fazem o papel da rede, e a um D1 em memória (o banco dos
- * clientes). `extras` com `DB: undefined` ou `RESEND_API_KEY: undefined` simula o que ainda não foi configurado.
+ * Ambiente de teste ligado a um GitHub, a um Resend e a um Turnstile falsos, que fazem o papel da rede, e a um D1 em memória
+ * (o banco dos clientes). `extras` com `DB: undefined`, `RESEND_API_KEY: undefined` etc. simula o que ainda não foi configurado.
  */
 export async function criarAmbienteComGithub(
   arquivos: ArquivosIniciais = arquivosDoRepositorioDeTeste(),
   extras: Partial<Ambiente> = {},
-): Promise<AmbienteDeTeste & { github: GithubFalso; banco: D1Falso; resend: ResendFalso }> {
+): Promise<AmbienteDeTeste & { github: GithubFalso; banco: D1Falso; resend: ResendFalso; turnstile: TurnstileFalso }> {
   let github!: GithubFalso;
   const banco = criarD1Falso();
   const resend = criarResendFalso(CHAVE_DO_RESEND_DE_TESTE);
-  const ambiente = await criarAmbienteDeTeste({ DB: banco, RESEND_API_KEY: CHAVE_DO_RESEND_DE_TESTE, ...extras }, (url, init) =>
-    url === URL_DO_RESEND ? resend.fetch(url, init) : github.fetch(url, init),
-  );
+  const turnstile = criarTurnstileFalso(SEGREDO_DO_TURNSTILE_DE_TESTE);
+  const env: Partial<Ambiente> = {
+    DB: banco,
+    RESEND_API_KEY: CHAVE_DO_RESEND_DE_TESTE,
+    CLIENTE_SEGREDO: SEGREDO_DO_CLIENTE_DE_TESTE,
+    TURNSTILE_SECRET: SEGREDO_DO_TURNSTILE_DE_TESTE,
+    ...extras,
+  };
+  const ambiente = await criarAmbienteDeTeste(env, (url, init) => {
+    if (url === URL_DO_RESEND) return resend.fetch(url, init);
+    if (url === URL_DO_TURNSTILE) return turnstile.fetch(url, init);
+    return github.fetch(url, init);
+  });
   github = criarGithubFalso({ arquivos, agora: ambiente.deps.agora });
-  return { ...ambiente, github, banco, resend };
+  return { ...ambiente, github, banco, resend, turnstile };
 }
````

````diff
diff --git a/scripts/painel/servidor.ts b/scripts/painel/servidor.ts
index 04e69e9..8ee5df9 100644
--- a/scripts/painel/servidor.ts
+++ b/scripts/painel/servidor.ts
@@ -13,6 +13,8 @@ import { criarD1Falso } from '../../src/lib/api/teste-d1';
 import { criarResendFalso, type ResendFalso } from '../../src/lib/api/teste-email';
 import { criarKvFalso } from '../../src/lib/api/teste-kv';
 import { criarGithubFalso, type ArquivosIniciais, type GithubFalso } from '../../src/lib/api/teste-github';
+import { criarTurnstileFalso } from '../../src/lib/api/teste-turnstile';
+import { URL_DO_TURNSTILE } from '../../src/lib/api/turnstile';
 import { servirEstatico } from '../servidor/estatico';
 
 export type OpcoesDoServidor = {
@@ -36,6 +38,7 @@ export type ServidorDoPainel = { url: string; github: GithubFalso; resend: Resen
 
 const TOKEN = 'token-falso-do-servidor-local';
 const CHAVE_DO_RESEND = 'chave-falsa-do-servidor-local';
+const SEGREDO_DO_TURNSTILE = 'segredo-falso-do-turnstile-local';
 
 /**
  * A API de verdade (`src/lib/api`) atrás de um servidor Node, com o GitHub, o KV, o D1 e o Resend de mentira (os e-mails
@@ -46,6 +49,7 @@ export async function iniciarServidorDoPainel(opcoes: OpcoesDoServidor): Promise
   const github = criarGithubFalso({ arquivos: opcoes.arquivos, token: TOKEN });
   const resend = criarResendFalso(CHAVE_DO_RESEND);
   const banco = criarD1Falso();
+  const turnstile = criarTurnstileFalso(SEGREDO_DO_TURNSTILE);
   const env: Ambiente = {
     ADMIN_SENHA_HASH: await gerarHashSenha(opcoes.senha, ITERACOES_MINIMAS),
     SESSAO_SEGREDO: randomBytes(32).toString('base64'),
@@ -56,12 +60,18 @@ export async function iniciarServidorDoPainel(opcoes: OpcoesDoServidor): Promise
     LIMITES: criarKvFalso(),
     DB: banco,
     RESEND_API_KEY: CHAVE_DO_RESEND,
+    CLIENTE_SEGREDO: randomBytes(32).toString('base64'),
+    TURNSTILE_SECRET: SEGREDO_DO_TURNSTILE,
   };
   const config = JSON.parse(String(opcoes.arquivos['content/config.json'])) as { loja: Dependencias['loja'] };
   const deps: Dependencias = {
     env,
     loja: { nome: config.loja.nome, email: config.loja.email, whatsapp: config.loja.whatsapp },
-    fetch: (url, init) => (url === URL_DO_RESEND ? resend.fetch(url, init) : github.fetch(url, init)),
+    fetch: (url, init) => {
+      if (url === URL_DO_RESEND) return resend.fetch(url, init);
+      if (url === URL_DO_TURNSTILE) return turnstile.fetch(url, init);
+      return github.fetch(url, init);
+    },
     agora: () => Date.now(),
     esperar: (ms) => new Promise((resolver) => setTimeout(resolver, ms)),
   };
````

- [ ] **Passo 4: rode e veja passar**

```bash
npx vitest run src/lib/api/acesso.test.ts src/lib/api/emails-de-clientes.test.ts src/lib/api/turnstile.test.ts
npx tsc --noEmit
```

Esperado: `Test Files  3 passed (3)` e `Tests  17 passed (17)`; `tsc` sem saída.

- [ ] **Passo 5: commit**

```bash
git add src/lib/api src/lib/clientes scripts/painel/servidor.ts
git commit -m "feat: os segredos do acesso do cliente (código de 6 números com HMAC, token da sessão), a verificação contra robôs e os e-mails do código e do novo pedido"
```

---

### Task 3: entrar com o código e sair

**`POST /api/cliente/codigo` (`{ email, finalidade, turnstile }` → 204), na ordem:**
1. o Origin e o JSON;
2. o banco, o `CLIENTE_SEGREDO` e o `TURNSTILE_SECRET` (sem algum deles, 500 dizendo o que falta);
3. o e-mail;
4. o Turnstile (403 "Não deu para confirmar que você não é um robô…");
5. a faxina;
6. os limites: 5 códigos por e-mail e 20 por IP por hora, e 5 cadastros por IP por dia (429);
7. a anotação do pedido.

**O que muda conforme a finalidade:**
- **entrar:** só o cliente ativo recebe, e o e-mail sai por `deps.adiar` (o `waitUntil` da Cloudflare). A resposta é sempre a mesma.
- **cadastro:** o código vai para qualquer e-mail, e um envio que falha dá 502 "Não foi possível enviar o e-mail agora…".

**`POST /api/cliente/entrar` (`{ email, codigo }` → `{ nome }` com o cookie `pc_cliente`):**
- o cookie dura 6 meses (`Max-Age=15811200`), vale só em `Path=/api` e é `HttpOnly; Secure; SameSite=Strict`;
- o código certo de um cliente bloqueado nesse meio-tempo não abre a sessão;
- o primeiro código certo confirma o e-mail.

**`POST /api/cliente/sair` → 204:** apaga a sessão e o cookie.

**Outras mudanças:**
- **`exigirSessaoDoCliente`:** consulta o banco a cada chamada e devolve 401 "Entre com o seu e-mail para continuar."; a sessão do painel não serve no lugar.
- **`Dependencias.adiar`:** nas Functions é o `waitUntil`; nos testes, as tarefas ficam numa fila que `terminarAdiadas()` espera.
- **`lerEmail`:** conferido como no cadastro, e vai para `dados.ts`.
- **O roteador:** as três rotas novas não pedem sessão.

**Arquivos:**
- Modificar: `src/lib/api/ambiente.ts`, `src/lib/api/clientes-no-banco.ts`, `src/lib/api/roteador.ts`, `src/lib/api/teste-api.ts`, `src/lib/api/tipos.ts`, `src/lib/clientes/dados.ts`, `scripts/painel/servidor.ts`
- Criar:
  - `src/lib/api/sessao-do-cliente.ts`, `src/lib/api/cliente.ts`;
  - `src/lib/api/teste-cliente.ts` (o ajudante dos testes da API do cliente);
  - `functions/api/cliente/codigo.ts`, `functions/api/cliente/entrar.ts` e `functions/api/cliente/sair.ts`.
- Testes: criar `src/lib/api/cliente.test.ts`; modificar `src/lib/api/roteador.test.ts`, `src/lib/api/independencia.test.ts` e `scripts/painel/servidor.test.ts`

**Interfaces:**
- Consome: Tasks 1 e 2.
- Produz:
  - em `sessao-do-cliente.ts`: `NOME_DO_COOKIE_DO_CLIENTE`, `cookieDoCliente(token)`, `cookieDeSaidaDoCliente()`, `tokenDoCookie(cabecalho)`, `semSessaoDoCliente()` e `exigirSessaoDoCliente(request, deps, db) → { cliente, hash }`;
  - em `cliente.ts`: os limites `CODIGOS_POR_EMAIL_POR_HORA`, `CODIGOS_POR_IP_POR_HORA` e `CADASTROS_POR_IP_POR_DIA`; os ajudantes `bancoDoCliente(deps, nomes)`, `receberDoSite(request, limite?)`, `lerEmailDoPedido`, `contextoDoSite` e `exigirCodigo(deps, db, email, finalidade, valor)`; os tratadores `manipularPedirCodigo`, `manipularEntrar` e `manipularSairDoCliente`;
  - em `clientes-no-banco.ts`: `obterClientePorEmail(db, email)` e `confirmarEmail(db, id, agora)`;
  - em `dados.ts`: `lerEmail(valor)`;
  - em `tipos.ts`: os códigos de erro `verificacao-falhou`, `codigo-incorreto`, `codigo-invalido` e `email-falhou`, e os tipos `PedidoDeCodigo`, `PedidoEntrar` e `RespostaEntrar`;
  - em `ambiente.ts`: `Dependencias.adiar`, `ContextoPages.waitUntil?` e `dependenciasPadrao(env, waitUntil?)`;
  - em `teste-api.ts`: `AmbienteDeTeste.terminarAdiadas()`;
  - em `teste-cliente.ts`: `criarAmbienteDoCliente(extras?)`, com `chamar`, `cadastrar`, `ultimoCodigo`, `pedirCodigo`, `entrarComo` e `cookie`.

- [ ] **Passo 1: escreva os testes**

`src/lib/api/cliente.test.ts`:

````ts
import { afterEach, describe, expect, it, vi } from 'vitest';
import { outroCliente } from '../clientes/teste-clientes';
import { DURACAO_DA_SESSAO_MS, VALIDADE_DO_CODIGO_MS } from './acesso-no-banco';
import { mudarSituacao } from './clientes-no-banco';
import { criarAmbienteDoCliente } from './teste-cliente';

const EMAIL = 'compras@boavista.com.br';
const HORA = 60 * 60 * 1000;

describe('pedir o código para entrar', () => {
  afterEach(() => vi.restoreAllMocks());

  it('o cliente ativo recebe "Seu código de acesso: 123 456"; a resposta é 204 e sem corpo', async () => {
    const amb = await criarAmbienteDoCliente();
    await amb.cadastrar();
    const r = await amb.pedirCodigo(' Compras@BoaVista.com.br ');
    expect([r.status, r.corpo, r.cabecalhos.get('cache-control')]).toEqual([204, null, 'no-store']);
    expect(await amb.ultimoCodigo(EMAIL)).toMatch(/^\d{6}$/);
    expect(amb.resend.enviados()[0].subject).toMatch(/^Seu código de acesso: \d{3} \d{3}$/);
    expect(amb.banco.ler<{ hmac: string }>('SELECT hmac FROM codigos')[0].hmac).toMatch(/^[0-9a-f]{64}$/);
  });

  it('pendente, bloqueado ou desconhecido: a mesma resposta, e nenhum e-mail nem código (não revela quem é cliente)', async () => {
    const amb = await criarAmbienteDoCliente();
    await amb.cadastrar('pendente');
    const bloqueado = await amb.cadastrar('ativo', outroCliente());
    await mudarSituacao(amb.banco, bloqueado.id, 'ativo', 'bloqueado', null, amb.deps.agora());
    for (const email of [EMAIL, 'joao@petexemplo.com.br', 'ninguem@nada.com.br']) {
      const r = await amb.pedirCodigo(email);
      expect([email, r.status, r.corpo]).toEqual([email, 204, null]);
    }
    await amb.terminarAdiadas();
    expect([amb.resend.enviados(), amb.banco.ler('SELECT * FROM codigos')]).toEqual([[], []]);
  });

  it('sem a verificação contra robôs, 403 e nada é contado nem enviado', async () => {
    const amb = await criarAmbienteDoCliente();
    await amb.cadastrar();
    const r = await amb.chamar('codigo', { email: EMAIL, finalidade: 'entrar', turnstile: 'falso' });
    expect([r.status, r.corpo.erro]).toEqual([403, 'verificacao-falhou']);
    expect(r.corpo.mensagem).toBe('Não deu para confirmar que você não é um robô. Recarregue a página e tente de novo.');
    expect(amb.banco.ler('SELECT * FROM tentativas')).toEqual([]);
  });

  it('até 5 códigos por e-mail por hora; depois de uma hora, libera de novo', async () => {
    const amb = await criarAmbienteDoCliente();
    await amb.cadastrar();
    for (let i = 0; i < 5; i++) expect((await amb.pedirCodigo(EMAIL)).status).toBe(204);
    const sexto = await amb.pedirCodigo(EMAIL);
    expect([sexto.status, sexto.corpo.mensagem]).toEqual([429, 'Muitos códigos pedidos para este e-mail. Espere uma hora e peça de novo.']);
    amb.avancar(HORA);
    expect((await amb.pedirCodigo(EMAIL)).status).toBe(204);
  });

  it('até 20 códigos por conexão por hora, para qualquer e-mail', async () => {
    const amb = await criarAmbienteDoCliente();
    for (let i = 0; i < 20; i++) expect((await amb.pedirCodigo(`pessoa${i}@x.com.br`, 'entrar', { ip: '1.2.3.4' })).status).toBe(204);
    expect((await amb.pedirCodigo('mais@x.com.br', 'entrar', { ip: '1.2.3.4' })).corpo.mensagem).toBe('Muitos códigos pedidos desta conexão. Espere uma hora e peça de novo.');
    expect((await amb.pedirCodigo('mais@x.com.br', 'entrar', { ip: '5.6.7.8' })).status).toBe(204);
  });

  it('e-mail inválido, finalidade desconhecida, sem Origin ou sem JSON: recusado', async () => {
    const amb = await criarAmbienteDoCliente();
    expect((await amb.pedirCodigo('maria@')).corpo.mensagem).toBe('E-mail inválido. Confira o @ e o domínio, como em nome@empresa.com.br.');
    expect((await amb.chamar('codigo', { email: EMAIL, finalidade: 'outra', turnstile: 'turnstile-ok' })).status).toBe(400);
    expect((await amb.pedirCodigo(EMAIL, 'entrar', { origem: 'https://outro.site' })).status).toBe(403);
    expect((await amb.pedirCodigo(EMAIL, 'entrar', { tipo: 'text/plain' })).status).toBe(415);
  });

  it('sem o banco, o segredo dos códigos ou o do Turnstile (prévias, ou antes de configurar), diz o que falta', async () => {
    for (const [falta, nome] of [['DB', 'DB'], ['CLIENTE_SEGREDO', 'CLIENTE_SEGREDO'], ['TURNSTILE_SECRET', 'TURNSTILE_SECRET']] as const) {
      const amb = await criarAmbienteDoCliente({ [falta]: undefined });
      const r = await amb.pedirCodigo(EMAIL);
      expect([r.status, r.corpo.erro, r.corpo.mensagem]).toEqual([500, 'configuracao', `Falta configurar na Cloudflare: ${nome}.`]);
    }
  });
});

describe('pedir o código do cadastro', () => {
  afterEach(() => vi.restoreAllMocks());

  it('vai para qualquer e-mail, com o assunto do cadastro, e conta no limite de 5 cadastros por conexão por dia', async () => {
    const amb = await criarAmbienteDoCliente();
    expect((await amb.pedirCodigo('novo@cliente.com.br', 'cadastro')).status).toBe(204);
    expect(amb.resend.enviados()[0]).toMatchObject({ to: ['novo@cliente.com.br'], subject: expect.stringMatching(/^Código para confirmar o cadastro: \d{3} \d{3}$/) });
    for (let i = 0; i < 4; i++) await amb.pedirCodigo(`n${i}@cliente.com.br`, 'cadastro');
    const sexto = await amb.pedirCodigo('outro@cliente.com.br', 'cadastro');
    expect([sexto.status, sexto.corpo.mensagem]).toEqual([429, 'Muitos pedidos de cadastro desta conexão hoje. Tente amanhã ou fale com a loja pelo WhatsApp.']);
  });

  it('se o e-mail não sai, a resposta diz (502) para a pessoa tentar de novo', async () => {
    const amb = await criarAmbienteDoCliente();
    vi.spyOn(console, 'error').mockImplementation(() => {});
    amb.resend.recusarAsProximas(1);
    const r = await amb.pedirCodigo('novo@cliente.com.br', 'cadastro');
    expect([r.status, r.corpo.erro, r.corpo.mensagem]).toEqual([
      502,
      'email-falhou',
      'Não foi possível enviar o e-mail agora. Tente de novo em alguns minutos ou fale com a loja pelo WhatsApp.',
    ]);
  });
});

describe('entrar com o código', () => {
  it('o código certo abre a sessão: o cookie pc_cliente vale 6 meses, só em /api, e o banco guarda só o hash', async () => {
    const amb = await criarAmbienteDoCliente();
    await amb.cadastrar();
    const r = await amb.entrarComo(EMAIL);
    expect([r.status, r.corpo]).toEqual([200, { nome: 'Boa Vista Agro' }]);
    const cookie = r.cabecalhos.get('set-cookie')!;
    expect(cookie).toMatch(/^pc_cliente=[A-Za-z0-9_-]{43}; Max-Age=15811200; Path=\/api; HttpOnly; Secure; SameSite=Strict$/);
    expect(DURACAO_DA_SESSAO_MS / 1000).toBe(15_811_200);
    const [sessao] = amb.banco.ler<{ hash: string }>('SELECT hash FROM sessoes');
    expect(sessao.hash).toMatch(/^[0-9a-f]{64}$/);
    expect(cookie).not.toContain(sessao.hash);
    expect(amb.banco.ler<{ email_confirmado_em: number | null }>('SELECT email_confirmado_em FROM clientes')[0].email_confirmado_em).not.toBeNull();
    expect(JSON.stringify(r.corpo)).not.toMatch(/lojista|atacado|categoria/);
  });

  it('código errado diz para conferir; na quinta tentativa errada, nem o certo vale e é preciso pedir outro', async () => {
    const amb = await criarAmbienteDoCliente();
    await amb.cadastrar();
    await amb.pedirCodigo(EMAIL);
    const certo = (await amb.ultimoCodigo(EMAIL))!;
    const errado = certo === '000000' ? '111111' : '000000';
    const erros = [];
    for (let i = 0; i < 5; i++) erros.push((await amb.chamar('entrar', { email: EMAIL, codigo: errado })).corpo);
    expect(erros.map((e) => e.erro)).toEqual(['codigo-incorreto', 'codigo-incorreto', 'codigo-incorreto', 'codigo-incorreto', 'codigo-invalido']);
    expect(erros[0].mensagem).toBe('Código incorreto. Confira o e-mail e digite de novo.');
    expect(erros[4].mensagem).toBe('Foram 5 tentativas erradas. Peça um código novo.');
    expect((await amb.chamar('entrar', { email: EMAIL, codigo: certo })).corpo.mensagem).toBe('Este código não vale mais. Peça um código novo.');
    expect(amb.cookie()).toBe('');
  });

  it('o código vale 30 minutos e só uma vez; colado com espaço também vale', async () => {
    const amb = await criarAmbienteDoCliente();
    await amb.cadastrar();
    await amb.pedirCodigo(EMAIL);
    const codigo = (await amb.ultimoCodigo(EMAIL))!;
    amb.avancar(VALIDADE_DO_CODIGO_MS);
    expect((await amb.chamar('entrar', { email: EMAIL, codigo })).corpo.erro).toBe('codigo-invalido');
    await amb.pedirCodigo(EMAIL);
    const novo = (await amb.ultimoCodigo(EMAIL))!;
    expect((await amb.chamar('entrar', { email: EMAIL, codigo: `${novo.slice(0, 3)} ${novo.slice(3)}` })).status).toBe(200);
    expect((await amb.chamar('entrar', { email: EMAIL, codigo: novo })).corpo.erro).toBe('codigo-invalido');
    expect((await amb.chamar('entrar', { email: EMAIL, codigo: '12' })).corpo.mensagem).toBe('Digite os 6 números do código.');
  });

  it('bloqueado depois de pedir o código: o código não abre sessão', async () => {
    const amb = await criarAmbienteDoCliente();
    const cliente = await amb.cadastrar();
    await amb.pedirCodigo(EMAIL);
    const codigo = await amb.ultimoCodigo(EMAIL);
    await mudarSituacao(amb.banco, cliente.id, 'ativo', 'bloqueado', null, amb.deps.agora());
    const r = await amb.chamar('entrar', { email: EMAIL, codigo });
    expect([r.status, r.corpo.erro]).toEqual([400, 'codigo-invalido']);
    expect(amb.banco.ler('SELECT * FROM sessoes')).toEqual([]);
  });
});

describe('sair', () => {
  it('apaga a sessão no banco e o cookie; sem sessão, só apaga o cookie', async () => {
    const amb = await criarAmbienteDoCliente();
    await amb.cadastrar();
    await amb.entrarComo(EMAIL);
    const r = await amb.chamar('sair', {});
    expect([r.status, r.cabecalhos.get('set-cookie')]).toEqual([204, 'pc_cliente=; Max-Age=0; Path=/api; HttpOnly; Secure; SameSite=Strict']);
    expect(amb.banco.ler('SELECT * FROM sessoes')).toEqual([]);
    expect((await amb.chamar('sair', {})).status).toBe(204);
    expect((await (await criarAmbienteDoCliente({ DB: undefined })).chamar('sair', {})).status).toBe(204);
  });
});
````

````diff
diff --git a/src/lib/api/roteador.test.ts b/src/lib/api/roteador.test.ts
index f08c5de..375db61 100644
--- a/src/lib/api/roteador.test.ts
+++ b/src/lib/api/roteador.test.ts
@@ -4,8 +4,11 @@ import { describe, expect, it } from 'vitest';
 import { ROTAS, tratarApi } from './roteador';
 import { criarAmbienteComGithub, pedido } from './teste-api';
 
+/** As rotas que existem justamente para quem ainda não tem sessão (ou para sair dela). */
+const ROTAS_SEM_SESSAO = ['login', 'logout', 'cliente/codigo', 'cliente/entrar', 'cliente/sair'];
+
 describe('roteador da API', () => {
-  it('tem as 7 rotas do spec §10 e as 6 da tela Clientes, com o método de cada uma', () => {
+  it('tem as 7 rotas do spec §10, as 6 da tela Clientes e as do cliente no site, com o método de cada uma', () => {
     expect(Object.fromEntries(Object.entries(ROTAS).map(([nome, rota]) => [nome, rota.metodo]))).toEqual({
       login: 'POST',
       logout: 'POST',
@@ -20,6 +23,9 @@ describe('roteador da API', () => {
       'clientes/recusar': 'POST',
       'clientes/bloquear': 'POST',
       'clientes/excluir': 'POST',
+      'cliente/codigo': 'POST',
+      'cliente/entrar': 'POST',
+      'cliente/sair': 'POST',
     });
   });
 
@@ -61,9 +67,9 @@ describe('roteador da API', () => {
     expect((await tratarApi(pedido('/api/estado', { metodo: 'DELETE' }), amb.deps)).status).toBe(405);
   });
 
-  it('toda rota, menos o login, responde 401 sem sessão', async () => {
+  it('toda rota, menos as de entrar e sair (do painel e do cliente), responde 401 sem sessão', async () => {
     const amb = await criarAmbienteComGithub();
-    for (const [nome, rota] of Object.entries(ROTAS).filter(([nome]) => nome !== 'login' && nome !== 'logout')) {
+    for (const [nome, rota] of Object.entries(ROTAS).filter(([nome]) => !ROTAS_SEM_SESSAO.includes(nome))) {
       const r = await tratarApi(pedido(`/api/${nome}`, { metodo: rota.metodo, corpo: rota.metodo === 'POST' ? {} : undefined }), amb.deps);
       expect([nome, r.status]).toEqual([nome, 401]);
     }
````

````diff
diff --git a/src/lib/api/independencia.test.ts b/src/lib/api/independencia.test.ts
index e7cf00d..3e5668a 100644
--- a/src/lib/api/independencia.test.ts
+++ b/src/lib/api/independencia.test.ts
@@ -34,8 +34,8 @@ const funcoes = (fs.readdirSync(path.join(raiz, 'functions', 'api'), { recursive
   .map((f) => path.join(raiz, 'functions', 'api', f));
 
 describe('a API roda nos Workers, sem Node', () => {
-  it('há 13 Pages Functions para conferir (7 do painel e 6 da tela Clientes)', () => {
-    expect(funcoes).toHaveLength(13);
+  it('há 16 Pages Functions para conferir (7 do painel, 6 da tela Clientes e 3 do cliente no site)', () => {
+    expect(funcoes).toHaveLength(16);
   });
 
   it.each(funcoes.map((f) => [path.basename(f), f]))('%s: nada do que ela carrega usa Node nem pacotes de fora', (_nome, entrada) => {
````

````diff
diff --git a/scripts/painel/servidor.test.ts b/scripts/painel/servidor.test.ts
index 5bd7d7a..1bd08dc 100644
--- a/scripts/painel/servidor.test.ts
+++ b/scripts/painel/servidor.test.ts
@@ -3,6 +3,7 @@ import os from 'node:os';
 import path from 'node:path';
 import { afterEach, beforeEach, describe, expect, it } from 'vitest';
 import { CLIENTE_VALIDO } from '../../src/lib/clientes/teste-clientes';
+import { TOKEN_DO_TURNSTILE_DE_TESTE } from '../../src/lib/clientes/turnstile';
 import { conteudoExemplo } from '../../src/lib/conteudo/exemplo';
 import { arquivosDeConteudo } from '../../src/lib/api/teste-github';
 import type { EstadoApi } from '../../src/lib/api/tipos';
@@ -158,6 +159,23 @@ describe('servidor local do painel', () => {
     expect((await fetch(`${url}/__teste/cliente-pendente`, { method: 'POST', body: '{}' })).status).toBe(400);
   });
 
+  it('o cliente entra sem conta nenhuma: o Turnstile de mentira aceita o token da página de teste e o código cai na caixa de saída', async () => {
+    const { url, chamar, entrar } = await subir({ rotasDeTeste: true });
+    const cookie = await entrar();
+    await chamar('/api/clientes/salvar', { method: 'POST', cookie, body: JSON.stringify({ dados: CLIENTE_VALIDO, categoria: 'lojista' }) });
+    const pedido = await chamar('/api/cliente/codigo', { method: 'POST', body: JSON.stringify({ email: 'compras@boavista.com.br', finalidade: 'entrar', turnstile: TOKEN_DO_TURNSTILE_DE_TESTE }) });
+    expect(pedido.status).toBe(204);
+    let codigo: string | undefined;
+    for (let i = 0; i < 50 && !codigo; i++) {
+      const caixa = (await (await fetch(`${url}/__teste/emails`)).json()) as { subject: string }[];
+      codigo = caixa.find((e) => e.subject.startsWith('Seu código de acesso'))?.subject.slice(-7).replace(' ', '');
+      if (!codigo) await new Promise((resolver) => setTimeout(resolver, 20));
+    }
+    const entrada = await chamar('/api/cliente/entrar', { method: 'POST', body: JSON.stringify({ email: 'compras@boavista.com.br', codigo }) });
+    expect([entrada.status, await entrada.json()]).toEqual([200, { nome: 'Boa Vista Agro' }]);
+    expect(entrada.headers.getSetCookie()[0]).toMatch(/^pc_cliente=/);
+  });
+
   it('a caixa de saída e o pedido pendente de teste ficam desligados por padrão', async () => {
     const { url } = await subir();
     expect((await fetch(`${url}/__teste/emails`)).status).toBe(404);
````

- [ ] **Passo 2: rode e veja falhar**

```bash
npx vitest run scripts/painel/servidor.test.ts src/lib/api/cliente.test.ts src/lib/api/independencia.test.ts src/lib/api/roteador.test.ts
```

Esperado: `Test Files  4 failed (4)` e `Tests  3 failed | 45 passed (48)`: `cliente.test.ts` não carrega (falta `./teste-cliente`), e falham a lista de rotas, a contagem de Functions e o teste do painel local.

- [ ] **Passo 3: a sessão, as rotas, as Functions, o ambiente e o ajudante dos testes**

````diff
diff --git a/src/lib/clientes/dados.ts b/src/lib/clientes/dados.ts
index da1cad6..ffa0a98 100644
--- a/src/lib/clientes/dados.ts
+++ b/src/lib/clientes/dados.ts
@@ -105,6 +105,13 @@ export function validarDadosDoCliente(dados: DadosDoCliente): ErrosDoCliente {
   return erros;
 }
 
+/** O e-mail das telas de entrar e de pedir o código, conferido como no cadastro: em minúsculas e sem espaços, ou `null`. */
+export function lerEmail(valor: unknown): string | null {
+  if (typeof valor !== 'string') return null;
+  const email = valor.trim().toLowerCase();
+  return email.length <= 254 && !CONTROLE.test(email) && EMAIL.test(email) ? email : null;
+}
+
 /** Lê os dados que chegaram na API: um objeto só com os 12 campos, todos texto. Qualquer outra coisa dá `null`. */
 export function lerDadosDoCliente(valor: unknown): DadosDoCliente | null {
   if (typeof valor !== 'object' || valor === null || Array.isArray(valor)) return null;
````

````diff
diff --git a/src/lib/api/ambiente.ts b/src/lib/api/ambiente.ts
index 0900748..546dd94 100644
--- a/src/lib/api/ambiente.ts
+++ b/src/lib/api/ambiente.ts
@@ -61,13 +61,19 @@ export type Dependencias = {
   /** Milissegundos desde 1970. */
   agora: () => number;
   esperar: (ms: number) => Promise<void>;
+  /**
+   * Termina uma tarefa depois da resposta (o `waitUntil` da Cloudflare): o e-mail do código de entrar sai assim, para o tempo
+   * da resposta não dizer se o e-mail tem cadastro.
+   */
+  adiar: (tarefa: Promise<unknown>) => void;
 };
 
 /** O que a Cloudflare entrega a cada Pages Function (só o que a API usa). */
-export type ContextoPages = { request: Request; env: Ambiente };
+export type ContextoPages = { request: Request; env: Ambiente; waitUntil?: (tarefa: Promise<unknown>) => void };
 
-export function dependenciasPadrao(env: Ambiente): Dependencias {
+export function dependenciasPadrao(env: Ambiente, waitUntil?: (tarefa: Promise<unknown>) => void): Dependencias {
   return {
+    adiar: (tarefa) => (waitUntil ? waitUntil(tarefa) : void tarefa.catch(() => {})),
     env,
     // O deploy empacota o `content/config.json` junto com as Functions: uma mudança em Configurações chega aqui no deploy seguinte.
     loja: { nome: config.loja.nome, email: config.loja.email, whatsapp: config.loja.whatsapp },
````

````diff
diff --git a/src/lib/api/clientes-no-banco.ts b/src/lib/api/clientes-no-banco.ts
index 250a56e..1e4c5f1 100644
--- a/src/lib/api/clientes-no-banco.ts
+++ b/src/lib/api/clientes-no-banco.ts
@@ -66,6 +66,17 @@ export async function obterCliente(db: BancoD1, id: number): Promise<ClienteDoPa
   return linha ? deLinha(linha) : null;
 }
 
+/** O cliente do e-mail (já normalizado: em minúsculas e sem espaços), em qualquer situação. */
+export async function obterClientePorEmail(db: BancoD1, email: string): Promise<ClienteDoPainel | null> {
+  const linha = await db.prepare(`SELECT ${COLUNAS} FROM clientes WHERE email = ?`).bind(email).first<Linha>();
+  return linha ? deLinha(linha) : null;
+}
+
+/** O primeiro código certo confirma o e-mail de quem a loja cadastrou (spec §7.5). Não mexe na versão do cliente. */
+export async function confirmarEmail(db: BancoD1, id: number, agora: number): Promise<void> {
+  await db.prepare('UPDATE clientes SET email_confirmado_em = ? WHERE id = ? AND email_confirmado_em IS NULL').bind(agora, id).run();
+}
+
 const emailRepetido = (razaoSocial?: string) =>
   new ErroApi(409, 'email-repetido', razaoSocial ? `Já existe um cliente com este e-mail: ${razaoSocial}.` : 'Já existe um cliente com este e-mail.');
 
````

````diff
diff --git a/src/lib/api/tipos.ts b/src/lib/api/tipos.ts
index 6aa2b90..9938365 100644
--- a/src/lib/api/tipos.ts
+++ b/src/lib/api/tipos.ts
@@ -30,6 +30,10 @@ export type CodigoErro =
   | 'cliente-inexistente'
   | 'email-repetido'
   | 'situacao-mudou'
+  | 'verificacao-falhou'
+  | 'codigo-incorreto'
+  | 'codigo-invalido'
+  | 'email-falhou'
   | 'interno';
 
 /** Corpo de toda resposta de erro. `conflitos` só vem no 409 de `/api/publicar`. */
@@ -114,3 +118,9 @@ export type PedidoDeCliente = { id: number };
 
 /** A resposta das ações que mudam um cliente. `email` vem quando a ação manda um e-mail (cadastrar, aprovar e recusar). */
 export type RespostaDeCliente = { cliente: ClienteDoPainel | null; email?: ResultadoDoEnvio };
+
+/** `POST /api/cliente/codigo` (spec da fase 8, §7.2 e §7.3): pede o código por e-mail, com o token do Turnstile. */
+export type PedidoDeCodigo = { email: string; finalidade: 'entrar' | 'cadastro'; turnstile: string };
+/** `POST /api/cliente/entrar`: o e-mail e o código digitado. A resposta traz só o nome de exibição, para o sinal do navegador. */
+export type PedidoEntrar = { email: string; codigo: string };
+export type RespostaEntrar = { nome: string };
````

`src/lib/api/sessao-do-cliente.ts`:

````ts
import { DURACAO_DA_SESSAO_MS, clienteDaSessao } from './acesso-no-banco';
import { hashDoToken } from './acesso';
import type { BancoD1, Dependencias } from './ambiente';
import { ErroApi } from './respostas';
import type { ClienteDoPainel } from './tipos';

/**
 * O cookie do cliente (spec da fase 8, §7.4), separado do `ra_sessao` do painel: um não serve no lugar do outro. Vai só para
 * `/api`, porque as páginas são estáticas e só as chamadas que elas fazem à API precisam dele.
 */
export const NOME_DO_COOKIE_DO_CLIENTE = 'pc_cliente';
const DURACAO_S = DURACAO_DA_SESSAO_MS / 1000;

const atributos = (validadeS: number) => `Max-Age=${validadeS}; Path=/api; HttpOnly; Secure; SameSite=Strict`;

export function cookieDoCliente(token: string): string {
  return `${NOME_DO_COOKIE_DO_CLIENTE}=${token}; ${atributos(DURACAO_S)}`;
}

export function cookieDeSaidaDoCliente(): string {
  return `${NOME_DO_COOKIE_DO_CLIENTE}=; ${atributos(0)}`;
}

/** O token do cookie, se tiver a forma de um (43 caracteres de Base64 de URL); qualquer outra coisa é `null`. */
export function tokenDoCookie(cabecalho: string | null): string | null {
  for (const parte of (cabecalho ?? '').split(';')) {
    const [nome, ...resto] = parte.trim().split('=');
    if (nome === NOME_DO_COOKIE_DO_CLIENTE) {
      const valor = resto.join('=');
      return /^[A-Za-z0-9_-]{43}$/.test(valor) ? valor : null;
    }
  }
  return null;
}

export const semSessaoDoCliente = () => new ErroApi(401, 'nao-autenticado', 'Entre com o seu e-mail para continuar.');

/** O cliente da sessão, ativo e com a sessão em dia, consultado no banco a cada chamada; senão, 401. */
export async function exigirSessaoDoCliente(request: Request, deps: Dependencias, db: BancoD1): Promise<{ cliente: ClienteDoPainel; hash: string }> {
  const token = tokenDoCookie(request.headers.get('cookie'));
  if (!token) throw semSessaoDoCliente();
  const hash = await hashDoToken(token);
  const cliente = await clienteDaSessao(db, hash, deps.agora());
  if (!cliente) throw semSessaoDoCliente();
  return { cliente, hash };
}
````

`src/lib/api/cliente.ts`:

````ts
import { lerEmail, nomeDeExibicao } from '../clientes/dados';
import { hashDoToken, hmacDoCodigo, lerCodigoDigitado, novoTokenDeSessao, sortearCodigo } from './acesso';
import { apagarSessao, conferirCodigo, contarTentativas, faxinar, guardarCodigo, guardarSessao, registrarTentativas, type FinalidadeDoCodigo } from './acesso-no-banco';
import type { BancoD1, Dependencias } from './ambiente';
import { prepararBanco } from './banco';
import { confirmarEmail, obterClientePorEmail } from './clientes-no-banco';
import { lerJson } from './corpo';
import { enviarEmail } from './email';
import { emailDoCodigoDeAcesso, emailDoCodigoDoCadastro, type ContextoDoEmail } from './emails-de-clientes';
import { exigirAmbiente, exigirJson, exigirOrigem, ipDoCliente } from './protecao';
import { comTratamento, ErroApi, respostaJson, respostaVazia } from './respostas';
import { cookieDeSaidaDoCliente, cookieDoCliente, tokenDoCookie } from './sessao-do-cliente';
import type { RespostaEntrar } from './tipos';
import { conferirTurnstile } from './turnstile';

/** Os limites contra abuso (spec da fase 8, §7.6), contados no banco: pedidos de código e de cadastro. */
export const CODIGOS_POR_EMAIL_POR_HORA = 5;
export const CODIGOS_POR_IP_POR_HORA = 20;
export const CADASTROS_POR_IP_POR_DIA = 5;
const HORA_MS = 60 * 60 * 1000;
const DIA_MS = 24 * HORA_MS;
/** Um e-mail, um código e o token do Turnstile cabem com folga em 4 KB. */
const LIMITE_DO_CORPO = 4 * 1024;

const invalido = (mensagem: string) => new ErroApi(400, 'pedido-invalido', mensagem);
const muitos = (mensagem: string) => new ErroApi(429, 'limite-de-tentativas', mensagem);

/** O banco, já na última versão do esquema, com o que as rotas do cliente pedem configurado (sem isso: 500 dizendo o que falta). */
export async function bancoDoCliente(deps: Dependencias, nomes: ('CLIENTE_SEGREDO' | 'TURNSTILE_SECRET')[] = []): Promise<BancoD1> {
  exigirAmbiente(deps.env, ['DB', ...nomes]);
  await prepararBanco(deps.env.DB!);
  return deps.env.DB!;
}

/** Os POST do site: o Origin, o JSON e um corpo que é um objeto (spec §9). */
export async function receberDoSite(request: Request, limite = LIMITE_DO_CORPO): Promise<Record<string, unknown>> {
  exigirOrigem(request);
  exigirJson(request);
  const corpo = await lerJson(request, limite);
  if (typeof corpo !== 'object' || corpo === null || Array.isArray(corpo)) throw invalido('Pedido inválido.');
  return corpo as Record<string, unknown>;
}

export function lerEmailDoPedido(valor: unknown): string {
  const email = lerEmail(valor);
  if (!email) throw invalido('E-mail inválido. Confira o @ e o domínio, como em nome@empresa.com.br.');
  return email;
}

export const contextoDoSite = (request: Request, deps: Dependencias): ContextoDoEmail => ({ loja: deps.loja, origem: new URL(request.url).origin });

/** Confere o Turnstile e os limites de quem pede um código, e anota o pedido. */
async function conferirPedidoDeCodigo(request: Request, deps: Dependencias, db: BancoD1, email: string, finalidade: FinalidadeDoCodigo, turnstile: unknown) {
  const ip = ipDoCliente(request);
  if (!(await conferirTurnstile(deps, turnstile, ip))) {
    throw new ErroApi(403, 'verificacao-falhou', 'Não deu para confirmar que você não é um robô. Recarregue a página e tente de novo.');
  }
  const agora = deps.agora();
  await faxinar(db, agora);
  if ((await contarTentativas(db, `codigo-email:${email}`, agora - HORA_MS)) >= CODIGOS_POR_EMAIL_POR_HORA) {
    throw muitos('Muitos códigos pedidos para este e-mail. Espere uma hora e peça de novo.');
  }
  if ((await contarTentativas(db, `codigo-ip:${ip}`, agora - HORA_MS)) >= CODIGOS_POR_IP_POR_HORA) {
    throw muitos('Muitos códigos pedidos desta conexão. Espere uma hora e peça de novo.');
  }
  if (finalidade === 'cadastro' && (await contarTentativas(db, `cadastro-ip:${ip}`, agora - DIA_MS)) >= CADASTROS_POR_IP_POR_DIA) {
    throw muitos('Muitos pedidos de cadastro desta conexão hoje. Tente amanhã ou fale com a loja pelo WhatsApp.');
  }
  await registrarTentativas(db, [`codigo-email:${email}`, `codigo-ip:${ip}`, ...(finalidade === 'cadastro' ? [`cadastro-ip:${ip}`] : [])], agora);
}

/**
 * `POST /api/cliente/codigo`: `{ email, finalidade, turnstile }` → 204 (spec §7.2 e §7.3).
 * - **entrar:** só um cliente ativo recebe o código, e a resposta é a mesma para qualquer e-mail (não revela quem é cliente).
 *   O e-mail sai depois da resposta, para o tempo dela também não revelar.
 * - **cadastro:** o código vai para qualquer e-mail; se o envio falhar, a resposta diz (502), para a pessoa tentar de novo.
 */
export function manipularPedirCodigo(request: Request, deps: Dependencias): Promise<Response> {
  return comTratamento(async () => {
    const corpo = await receberDoSite(request);
    const db = await bancoDoCliente(deps, ['CLIENTE_SEGREDO', 'TURNSTILE_SECRET']);
    const email = lerEmailDoPedido(corpo.email);
    if (corpo.finalidade !== 'entrar' && corpo.finalidade !== 'cadastro') throw invalido('Pedido inválido.');
    const finalidade: FinalidadeDoCodigo = corpo.finalidade;
    await conferirPedidoDeCodigo(request, deps, db, email, finalidade, corpo.turnstile);

    const codigo = sortearCodigo();
    const guardar = async () => guardarCodigo(db, email, finalidade, await hmacDoCodigo(deps.env.CLIENTE_SEGREDO!, finalidade, email, codigo), deps.agora());
    if (finalidade === 'entrar') {
      const cliente = await obterClientePorEmail(db, email);
      if (cliente?.situacao === 'ativo') {
        await guardar();
        deps.adiar(enviarEmail(deps, emailDoCodigoDeAcesso(cliente.dados, codigo, contextoDoSite(request, deps))));
      }
      return respostaVazia(204);
    }
    await guardar();
    if ((await enviarEmail(deps, emailDoCodigoDoCadastro(email, codigo, contextoDoSite(request, deps)))) === 'falhou') {
      throw new ErroApi(502, 'email-falhou', 'Não foi possível enviar o e-mail agora. Tente de novo em alguns minutos ou fale com a loja pelo WhatsApp.');
    }
    return respostaVazia(204);
  });
}

/** Lê o código digitado e o confere; um código que não vale mais pede outro. */
export async function exigirCodigo(deps: Dependencias, db: BancoD1, email: string, finalidade: FinalidadeDoCodigo, valor: unknown): Promise<void> {
  const codigo = lerCodigoDigitado(valor);
  if (!codigo) throw invalido('Digite os 6 números do código.');
  const resultado = await conferirCodigo(db, email, finalidade, await hmacDoCodigo(deps.env.CLIENTE_SEGREDO!, finalidade, email, codigo), deps.agora());
  if (resultado === 'errado') throw new ErroApi(400, 'codigo-incorreto', 'Código incorreto. Confira o e-mail e digite de novo.');
  if (resultado === 'esgotado') throw new ErroApi(400, 'codigo-invalido', 'Foram 5 tentativas erradas. Peça um código novo.');
  if (resultado === 'inexistente') throw new ErroApi(400, 'codigo-invalido', 'Este código não vale mais. Peça um código novo.');
}

/** `POST /api/cliente/entrar`: `{ email, codigo }` → `{ nome }` e o cookie da sessão, que dura 6 meses (spec §7.3 e §7.4). */
export function manipularEntrar(request: Request, deps: Dependencias): Promise<Response> {
  return comTratamento(async () => {
    const corpo = await receberDoSite(request);
    const db = await bancoDoCliente(deps, ['CLIENTE_SEGREDO']);
    const email = lerEmailDoPedido(corpo.email);
    await exigirCodigo(deps, db, email, 'entrar', corpo.codigo);
    // O código só nasce para quem está ativo, mas a loja pode ter bloqueado o cliente nos 30 minutos de validade.
    const cliente = await obterClientePorEmail(db, email);
    if (cliente?.situacao !== 'ativo') throw new ErroApi(400, 'codigo-invalido', 'Este código não vale mais. Peça um código novo.');
    const token = novoTokenDeSessao();
    await guardarSessao(db, await hashDoToken(token), cliente.id, deps.agora());
    await confirmarEmail(db, cliente.id, deps.agora());
    const resposta: RespostaEntrar = { nome: nomeDeExibicao(cliente.dados) };
    return respostaJson(resposta, 200, { 'set-cookie': cookieDoCliente(token) });
  });
}

/** `POST /api/cliente/sair` → 204: apaga a sessão no banco e o cookie. Sem sessão (ou sem banco), só apaga o cookie. */
export function manipularSairDoCliente(request: Request, deps: Dependencias): Promise<Response> {
  return comTratamento(async () => {
    exigirOrigem(request);
    const token = tokenDoCookie(request.headers.get('cookie'));
    if (token && deps.env.DB) {
      await prepararBanco(deps.env.DB);
      await apagarSessao(deps.env.DB, await hashDoToken(token));
    }
    return respostaVazia(204, { 'set-cookie': cookieDeSaidaDoCliente() });
  });
}
````

````diff
diff --git a/src/lib/api/roteador.ts b/src/lib/api/roteador.ts
index 6098719..9ec5472 100644
--- a/src/lib/api/roteador.ts
+++ b/src/lib/api/roteador.ts
@@ -1,5 +1,6 @@
 import type { Dependencias } from './ambiente';
 import { manipularBlob } from './blob';
+import { manipularEntrar, manipularPedirCodigo, manipularSairDoCliente } from './cliente';
 import {
   manipularAprovarCliente,
   manipularBloquearCliente,
@@ -20,7 +21,8 @@ export type Rota = { metodo: 'GET' | 'POST'; tratar: Tratador };
 
 /**
  * As rotas da API (spec §10). Um arquivo em `functions/api/` por rota chama o tratador daqui: `clientes/lista` fica em
- * `functions/api/clientes/lista.ts`. As de `clientes/` servem a tela Clientes do painel (spec da fase 8, §7.5).
+ * `functions/api/clientes/lista.ts`. As de `clientes/` servem a tela Clientes do painel (spec da fase 8, §7.5); as de `cliente/`, o
+ * cliente no site (fase 8b2), com a sessão dele e não a do painel.
  */
 export const ROTAS = {
   login: { metodo: 'POST', tratar: manipularLogin },
@@ -36,6 +38,9 @@ export const ROTAS = {
   'clientes/recusar': { metodo: 'POST', tratar: manipularRecusarCliente },
   'clientes/bloquear': { metodo: 'POST', tratar: manipularBloquearCliente },
   'clientes/excluir': { metodo: 'POST', tratar: manipularExcluirCliente },
+  'cliente/codigo': { metodo: 'POST', tratar: manipularPedirCodigo },
+  'cliente/entrar': { metodo: 'POST', tratar: manipularEntrar },
+  'cliente/sair': { metodo: 'POST', tratar: manipularSairDoCliente },
 } as const satisfies Record<string, Rota>;
 
 export type NomeDeRota = keyof typeof ROTAS;
````

`functions/api/cliente/codigo.ts`:

````ts
import { dependenciasPadrao, type ContextoPages } from '../../../src/lib/api/ambiente';
import { ROTAS } from '../../../src/lib/api/roteador';

export const onRequestPost = (contexto: ContextoPages) =>
  ROTAS['cliente/codigo'].tratar(contexto.request, dependenciasPadrao(contexto.env, contexto.waitUntil?.bind(contexto)));
````

`functions/api/cliente/entrar.ts`:

````ts
import { dependenciasPadrao, type ContextoPages } from '../../../src/lib/api/ambiente';
import { ROTAS } from '../../../src/lib/api/roteador';

export const onRequestPost = (contexto: ContextoPages) =>
  ROTAS['cliente/entrar'].tratar(contexto.request, dependenciasPadrao(contexto.env, contexto.waitUntil?.bind(contexto)));
````

`functions/api/cliente/sair.ts`:

````ts
import { dependenciasPadrao, type ContextoPages } from '../../../src/lib/api/ambiente';
import { ROTAS } from '../../../src/lib/api/roteador';

export const onRequestPost = (contexto: ContextoPages) =>
  ROTAS['cliente/sair'].tratar(contexto.request, dependenciasPadrao(contexto.env, contexto.waitUntil?.bind(contexto)));
````

````diff
diff --git a/src/lib/api/teste-api.ts b/src/lib/api/teste-api.ts
index cc15167..dd8ccb8 100644
--- a/src/lib/api/teste-api.ts
+++ b/src/lib/api/teste-api.ts
@@ -28,6 +28,8 @@ export type AmbienteDeTeste = {
   /** Esperas pedidas por `esperar` (o relógio avança junto, sem esperar de verdade). */
   esperas: number[];
   avancar: (ms: number) => void;
+  /** Espera as tarefas que a API deixou para depois da resposta (o e-mail do código de entrar). */
+  terminarAdiadas: () => Promise<void>;
   /** Valor do `Cookie` de uma sessão aberta agora. */
   cookieAberto: () => Promise<string>;
 };
@@ -49,6 +51,7 @@ export async function criarAmbienteDeTeste(
     LIMITES: kv,
     ...extras,
   };
+  const adiadas: Promise<unknown>[] = [];
   const deps: Dependencias = {
     env,
     loja: LOJA_DE_TESTE,
@@ -58,11 +61,15 @@ export async function criarAmbienteDeTeste(
       esperas.push(ms);
       agora += ms;
     },
+    adiar: (tarefa) => void adiadas.push(tarefa),
   };
   return {
     deps,
     kv,
     esperas,
+    terminarAdiadas: async () => {
+      await Promise.all(adiadas.splice(0));
+    },
     avancar: (ms) => {
       agora += ms;
     },
````

`src/lib/api/teste-cliente.ts`:

````ts
import { CLIENTE_VALIDO } from '../clientes/teste-clientes';
import { TOKEN_DO_TURNSTILE_DE_TESTE } from '../clientes/turnstile';
import type { DadosDoCliente } from '../clientes/dados';
import type { Ambiente } from './ambiente';
import { prepararBanco } from './banco';
import { inserirCliente } from './clientes-no-banco';
import { tratarApi } from './roteador';
import { criarAmbienteComGithub, pedido } from './teste-api';
import type { SituacaoDoCliente } from './tipos';

type Opcoes = Parameters<typeof pedido>[1];

/**
 * Só para os testes da API do cliente: o ambiente de teste, um "navegador" que guarda o cookie `pc_cliente` e atalhos para
 * cadastrar um cliente direto no banco, pedir o código e ler o número na caixa de saída do Resend de mentira.
 */
export async function criarAmbienteDoCliente(extras: Partial<Ambiente> = {}) {
  const amb = await criarAmbienteComGithub(undefined, extras);
  let cookie = '';
  const chamar = async (caminho: string, corpo?: unknown, opcoes: Opcoes = {}) => {
    const r = await tratarApi(pedido(`/api/cliente/${caminho}`, { metodo: corpo === undefined ? 'GET' : 'POST', corpo, cookie: cookie || undefined, ...opcoes }), amb.deps);
    const definido = r.headers.get('set-cookie');
    if (definido) cookie = definido.startsWith('pc_cliente=;') ? '' : definido.split(';')[0];
    const texto = await r.text();
    return { status: r.status, cabecalhos: r.headers, corpo: texto ? JSON.parse(texto) : null };
  };
  const cadastrar = async (situacao: SituacaoDoCliente = 'ativo', dados: DadosDoCliente = CLIENTE_VALIDO) => {
    await prepararBanco(amb.banco);
    return inserirCliente(amb.banco, { dados, situacao, categoria: situacao === 'pendente' ? null : 'lojista', emailConfirmado: false, agora: amb.deps.agora() });
  };
  /** O último código que chegou ao e-mail (o número do assunto), depois de terminar os envios adiados. */
  const ultimoCodigo = async (email: string) => {
    await amb.terminarAdiadas();
    const recebido = amb.resend.enviados().filter((e) => e.to[0] === email).at(-1);
    return recebido?.subject.match(/(\d{3}) (\d{3})$/)?.slice(1).join('') ?? null;
  };
  const pedirCodigo = (email: string, finalidade: 'entrar' | 'cadastro' = 'entrar', opcoes: Opcoes = {}) =>
    chamar('codigo', { email, finalidade, turnstile: TOKEN_DO_TURNSTILE_DE_TESTE }, opcoes);
  /** Pede o código, lê no e-mail e entra: o cookie fica no "navegador". */
  const entrarComo = async (email: string) => {
    await pedirCodigo(email);
    return chamar('entrar', { email, codigo: await ultimoCodigo(email) });
  };
  return { ...amb, chamar, cadastrar, ultimoCodigo, pedirCodigo, entrarComo, cookie: () => cookie, trocarCookie: (novo: string) => void (cookie = novo) };
}
````

````diff
diff --git a/scripts/painel/servidor.ts b/scripts/painel/servidor.ts
index 8ee5df9..4e3b607 100644
--- a/scripts/painel/servidor.ts
+++ b/scripts/painel/servidor.ts
@@ -74,6 +74,7 @@ export async function iniciarServidorDoPainel(opcoes: OpcoesDoServidor): Promise
     },
     agora: () => Date.now(),
     esperar: (ms) => new Promise((resolver) => setTimeout(resolver, ms)),
+    adiar: (tarefa) => void tarefa.catch((e: unknown) => console.error('Falha numa tarefa adiada:', e instanceof Error ? e.message : e)),
   };
 
   // O "build": quando a branch avança, `/versao.json` passa a mostrar o commit novo depois do atraso.
````

- [ ] **Passo 4: rode e veja passar**

```bash
npx vitest run scripts/painel/servidor.test.ts src/lib/api/cliente.test.ts src/lib/api/independencia.test.ts src/lib/api/roteador.test.ts
npx tsc --noEmit
```

Esperado: `Test Files  4 passed (4)` e `Tests  68 passed (68)`; `tsc` sem saída.

- [ ] **Passo 5: rode a suíte inteira** (o ambiente de teste mudou para todos)

```bash
npx vitest run
```

Esperado: `Test Files  183 passed (183)` e `Tests  1747 passed (1747)`.

- [ ] **Passo 6: commit**

```bash
git add functions src/lib/api src/lib/clientes scripts/painel
git commit -m "feat: entrar com o código por e-mail: pedir o código (com a verificação contra robôs e os limites), abrir a sessão de 6 meses e sair"
```

---

### Task 4: pedir cadastro e Minha conta na API

**`POST /api/cliente/cadastro` (`{ dados, codigo, aceite: true }` → 201 `{ situacao: 'pendente' }`):**
- valida os dados com as regras do painel (`lerDados`, agora exportado de `clientes.ts`) e exige o aceite;
- confere o código de **cadastro**;
- e-mail ativo ou bloqueado dá 409 `ja-cadastrado`, e pendente dá 409 `cadastro-em-analise`, sempre só depois do código;
- grava o pedido pendente, com o e-mail confirmado;
- avisa a loja por `deps.adiar`.

**Com a sessão do cliente:**
- **`GET /api/cliente/conta`:** devolve `{ nome, dados, alteradoEm }`, sem categoria nem situação.
- **`POST /api/cliente/dados` (`{ dados, alteradoEm }`):**
  - troca os dados, mas força o e-mail e o CNPJ que estão no banco;
  - usa a concorrência otimista da 8b1: se a versão mudou, 409 "Os seus dados mudaram em outra tela…".
- **`POST /api/cliente/excluir` → 204:** apaga o cliente, as sessões, os códigos e o cookie.

**Arquivos:**
- Modificar: `src/lib/api/cliente.ts`, `src/lib/api/clientes.ts`, `src/lib/api/roteador.ts`, `src/lib/api/tipos.ts`
- Criar: `functions/api/cliente/cadastro.ts`, `functions/api/cliente/conta.ts`, `functions/api/cliente/dados.ts` e `functions/api/cliente/excluir.ts`
- Testes: criar `src/lib/api/conta-do-cliente.test.ts`; modificar `src/lib/api/roteador.test.ts` e `src/lib/api/independencia.test.ts`

**Interfaces:**
- Consome: Tasks 1 a 3; `alterarCliente`, `apagarCliente` e `inserirCliente` (8b1).
- Produz:
  - os tratadores `manipularPedirCadastro`, `manipularConta`, `manipularSalvarDados` e `manipularExcluirConta`;
  - `lerDados`, exportado de `clientes.ts`;
  - em `tipos.ts`: os códigos `ja-cadastrado` e `cadastro-em-analise`, e os tipos `PedidoDeCadastro`, `ContaDoCliente` e `PedidoSalvarDados`.

- [ ] **Passo 1: escreva os testes**

`src/lib/api/conta-do-cliente.test.ts`:

````ts
import { describe, expect, it } from 'vitest';
import { CLIENTE_VALIDO, outroCliente } from '../clientes/teste-clientes';
import { guardarCodigo } from './acesso-no-banco';
import { alterarCliente, mudarSituacao, obterCliente } from './clientes-no-banco';
import { tratarApi } from './roteador';
import { pedido } from './teste-api';
import { criarAmbienteDoCliente } from './teste-cliente';

const EMAIL = 'compras@boavista.com.br';
const NOVO = outroCliente({ email: 'novo@petexemplo.com.br' });

/** Pede o código do cadastro, lê no e-mail e manda o formulário. */
async function pedirCadastro(amb: Awaited<ReturnType<typeof criarAmbienteDoCliente>>, dados = NOVO, extras: Record<string, unknown> = {}) {
  await amb.pedirCodigo(dados.email, 'cadastro');
  const codigo = await amb.ultimoCodigo(dados.email.trim().toLowerCase());
  return amb.chamar('cadastro', { dados, codigo, aceite: true, ...extras });
}

describe('pedir cadastro', () => {
  it('com o código certo, o pedido fica pendente, com o e-mail confirmado, e a loja recebe o aviso', async () => {
    const amb = await criarAmbienteDoCliente();
    const r = await pedirCadastro(amb);
    expect([r.status, r.corpo]).toEqual([201, { situacao: 'pendente' }]);
    const [guardado] = amb.banco.ler<{ situacao: string; categoria: string | null; email_confirmado_em: number | null }>('SELECT situacao, categoria, email_confirmado_em FROM clientes');
    expect([guardado.situacao, guardado.categoria, guardado.email_confirmado_em !== null]).toEqual(['pendente', null, true]);
    await amb.terminarAdiadas();
    expect(amb.resend.enviados().at(-1)).toMatchObject({ to: ['loja@loja.test'], subject: 'Novo pedido de cadastro: Pet Shop Exemplo Ltda' });
  });

  it('sem o aceite da Política, com dados inválidos ou com o código errado, nada é guardado', async () => {
    const amb = await criarAmbienteDoCliente();
    expect((await pedirCadastro(amb, NOVO, { aceite: false })).corpo.mensagem).toBe('Marque que leu a Política de Privacidade e concorda com o uso dos dados.');
    expect((await pedirCadastro(amb, { ...NOVO, cep: '1' })).corpo.mensagem).toBe('CEP: CEP inválido: são 8 números.');
    expect((await amb.chamar('cadastro', { dados: NOVO, codigo: '000000', aceite: true })).corpo.erro).toMatch(/^codigo-/);
    expect(amb.banco.ler('SELECT * FROM clientes')).toEqual([]);
  });

  it('o código de entrar não confirma um cadastro', async () => {
    const amb = await criarAmbienteDoCliente();
    await amb.cadastrar('ativo', outroCliente({ email: 'outro@x.com.br' }));
    await amb.pedirCodigo('outro@x.com.br');
    const codigo = await amb.ultimoCodigo('outro@x.com.br');
    const r = await amb.chamar('cadastro', { dados: outroCliente({ email: 'outro@x.com.br' }), codigo, aceite: true });
    expect([r.status, r.corpo.erro]).toEqual([400, 'codigo-invalido']);
  });

  it('e-mail que já tem cadastro ou pedido em análise: só depois do código certo a tela fica sabendo', async () => {
    const amb = await criarAmbienteDoCliente();
    await amb.cadastrar('ativo');
    const r = await pedirCadastro(amb, CLIENTE_VALIDO);
    expect([r.status, r.corpo.erro, r.corpo.mensagem]).toEqual([409, 'ja-cadastrado', 'Este e-mail já tem cadastro. Entre com ele.']);
    await pedirCadastro(amb);
    const deNovo = await pedirCadastro(amb);
    expect([deNovo.status, deNovo.corpo.erro]).toEqual([409, 'cadastro-em-analise']);
    expect((await amb.chamar('cadastro', { dados: CLIENTE_VALIDO, codigo: '123456', aceite: true })).corpo.erro).toMatch(/^codigo-/);
  });
});

describe('minha conta', () => {
  it('sem sessão, 401; com a sessão do painel no lugar, também 401', async () => {
    const amb = await criarAmbienteDoCliente();
    expect((await amb.chamar('conta')).status).toBe(401);
    const painel = await amb.cookieAberto();
    const r = await tratarApi(pedido('/api/cliente/conta', { metodo: 'GET', cookie: painel }), amb.deps);
    expect([r.status, (await r.json()).mensagem]).toEqual([401, 'Entre com o seu e-mail para continuar.']);
  });

  it('o cookie do cliente não abre o painel', async () => {
    const amb = await criarAmbienteDoCliente();
    await amb.cadastrar();
    await amb.entrarComo(EMAIL);
    expect((await tratarApi(pedido('/api/clientes/lista', { metodo: 'GET', cookie: amb.cookie() }), amb.deps)).status).toBe(401);
    expect((await tratarApi(pedido('/api/estado', { metodo: 'GET', cookie: amb.cookie() }), amb.deps)).status).toBe(401);
  });

  it('com a sessão, mostra o nome e os dados, sem a categoria e sem cache', async () => {
    const amb = await criarAmbienteDoCliente();
    const cliente = await amb.cadastrar();
    await amb.entrarComo(EMAIL);
    const r = await amb.chamar('conta');
    expect([r.status, r.cabecalhos.get('cache-control')]).toEqual([200, 'no-store']);
    expect(r.corpo).toEqual({ nome: 'Boa Vista Agro', dados: cliente.dados, alteradoEm: cliente.alteradoEm });
    expect(JSON.stringify(r.corpo)).not.toMatch(/lojista|atacado|categoria|situacao/);
  });

  it('salvar muda os dados, menos o e-mail e o CNPJ, que só a loja muda', async () => {
    const amb = await criarAmbienteDoCliente();
    const cliente = await amb.cadastrar();
    await amb.entrarComo(EMAIL);
    const r = await amb.chamar('dados', { dados: { ...CLIENTE_VALIDO, contato: 'Ana Lima', email: 'outro@x.com.br', cnpj: '11.444.777/0001-61' }, alteradoEm: cliente.alteradoEm });
    expect(r.status).toBe(200);
    expect(r.corpo.dados).toMatchObject({ contato: 'Ana Lima', email: EMAIL, cnpj: '11222333000181' });
    expect((await obterCliente(amb.banco, cliente.id))?.categoria).toBe('lojista');
  });

  it('se a loja mudou o cadastro depois que a tela abriu, 409 e nada é gravado por cima', async () => {
    const amb = await criarAmbienteDoCliente();
    const cliente = await amb.cadastrar();
    await amb.entrarComo(EMAIL);
    amb.avancar(1000);
    await alterarCliente(amb.banco, cliente.id, { ...CLIENTE_VALIDO, cidade: 'Joaçaba' }, 'atacado', amb.deps.agora(), Date.parse(cliente.alteradoEm));
    const r = await amb.chamar('dados', { dados: { ...CLIENTE_VALIDO, contato: 'Ana Lima' }, alteradoEm: cliente.alteradoEm });
    expect([r.status, r.corpo.mensagem]).toEqual([409, 'Os seus dados mudaram em outra tela. Recarregue a página para ver os dados de agora.']);
    expect((await obterCliente(amb.banco, cliente.id))?.dados).toMatchObject({ cidade: 'Joaçaba', contato: 'Maria Souza' });
    expect((await amb.chamar('dados', { dados: CLIENTE_VALIDO })).status).toBe(400);
  });

  it('bloquear pelo painel derruba a sessão na hora; excluir a própria conta apaga tudo e o cookie', async () => {
    const amb = await criarAmbienteDoCliente();
    const cliente = await amb.cadastrar();
    await amb.entrarComo(EMAIL);
    await mudarSituacao(amb.banco, cliente.id, 'ativo', 'bloqueado', null, amb.deps.agora());
    expect((await amb.chamar('conta')).status).toBe(401);
    await mudarSituacao(amb.banco, cliente.id, 'bloqueado', 'ativo', null, amb.deps.agora());
    await amb.entrarComo(EMAIL);
    await guardarCodigo(amb.banco, EMAIL, 'entrar', 'x', amb.deps.agora());
    const r = await amb.chamar('excluir', {});
    expect([r.status, r.cabecalhos.get('set-cookie')?.startsWith('pc_cliente=;')]).toEqual([204, true]);
    expect([amb.banco.ler('SELECT * FROM clientes'), amb.banco.ler('SELECT * FROM sessoes'), amb.banco.ler('SELECT * FROM codigos')]).toEqual([[], [], []]);
  });

  it('sem o banco (prévias), a conta diz o que falta configurar', async () => {
    const amb = await criarAmbienteDoCliente({ DB: undefined });
    expect((await amb.chamar('conta')).corpo).toMatchObject({ erro: 'configuracao', mensagem: 'Falta configurar na Cloudflare: DB.' });
  });
});
````

````diff
diff --git a/src/lib/api/roteador.test.ts b/src/lib/api/roteador.test.ts
index 375db61..9f0eefe 100644
--- a/src/lib/api/roteador.test.ts
+++ b/src/lib/api/roteador.test.ts
@@ -5,7 +5,7 @@ import { ROTAS, tratarApi } from './roteador';
 import { criarAmbienteComGithub, pedido } from './teste-api';
 
 /** As rotas que existem justamente para quem ainda não tem sessão (ou para sair dela). */
-const ROTAS_SEM_SESSAO = ['login', 'logout', 'cliente/codigo', 'cliente/entrar', 'cliente/sair'];
+const ROTAS_SEM_SESSAO = ['login', 'logout', 'cliente/codigo', 'cliente/entrar', 'cliente/sair', 'cliente/cadastro'];
 
 describe('roteador da API', () => {
   it('tem as 7 rotas do spec §10, as 6 da tela Clientes e as do cliente no site, com o método de cada uma', () => {
@@ -26,6 +26,10 @@ describe('roteador da API', () => {
       'cliente/codigo': 'POST',
       'cliente/entrar': 'POST',
       'cliente/sair': 'POST',
+      'cliente/cadastro': 'POST',
+      'cliente/conta': 'GET',
+      'cliente/dados': 'POST',
+      'cliente/excluir': 'POST',
     });
   });
 
````

````diff
diff --git a/src/lib/api/independencia.test.ts b/src/lib/api/independencia.test.ts
index 3e5668a..77609d1 100644
--- a/src/lib/api/independencia.test.ts
+++ b/src/lib/api/independencia.test.ts
@@ -34,8 +34,8 @@ const funcoes = (fs.readdirSync(path.join(raiz, 'functions', 'api'), { recursive
   .map((f) => path.join(raiz, 'functions', 'api', f));
 
 describe('a API roda nos Workers, sem Node', () => {
-  it('há 16 Pages Functions para conferir (7 do painel, 6 da tela Clientes e 3 do cliente no site)', () => {
-    expect(funcoes).toHaveLength(16);
+  it('há 20 Pages Functions para conferir (7 do painel, 6 da tela Clientes e 7 do cliente no site)', () => {
+    expect(funcoes).toHaveLength(20);
   });
 
   it.each(funcoes.map((f) => [path.basename(f), f]))('%s: nada do que ela carrega usa Node nem pacotes de fora', (_nome, entrada) => {
````

- [ ] **Passo 2: rode e veja falhar**

```bash
npx vitest run src/lib/api/conta-do-cliente.test.ts src/lib/api/independencia.test.ts src/lib/api/roteador.test.ts
```

Esperado: `Test Files  3 failed (3)` e `Tests  12 failed | 40 passed (52)`: as rotas novas ainda dão 404, e as listas de rotas e de Functions ainda são as da Task 3.

- [ ] **Passo 3: o cadastro, a conta, as rotas e as Functions**

````diff
diff --git a/src/lib/api/clientes.ts b/src/lib/api/clientes.ts
index 2d82a0d..751d010 100644
--- a/src/lib/api/clientes.ts
+++ b/src/lib/api/clientes.ts
@@ -52,7 +52,7 @@ function lerCategoria(valor: unknown): CategoriaDePreco {
 }
 
 /** Os dados conferidos com as mesmas regras do formulário: a mensagem diz o primeiro campo errado. */
-function lerDados(valor: unknown): DadosDoCliente {
+export function lerDados(valor: unknown): DadosDoCliente {
   const dados = lerDadosDoCliente(valor);
   if (!dados) throw invalido('Os dados do cliente vieram incompletos.');
   const erros = validarDadosDoCliente(dados);
````

````diff
diff --git a/src/lib/api/tipos.ts b/src/lib/api/tipos.ts
index 9938365..77bd79e 100644
--- a/src/lib/api/tipos.ts
+++ b/src/lib/api/tipos.ts
@@ -34,6 +34,8 @@ export type CodigoErro =
   | 'codigo-incorreto'
   | 'codigo-invalido'
   | 'email-falhou'
+  | 'ja-cadastrado'
+  | 'cadastro-em-analise'
   | 'interno';
 
 /** Corpo de toda resposta de erro. `conflitos` só vem no 409 de `/api/publicar`. */
@@ -124,3 +126,9 @@ export type PedidoDeCodigo = { email: string; finalidade: 'entrar' | 'cadastro';
 /** `POST /api/cliente/entrar`: o e-mail e o código digitado. A resposta traz só o nome de exibição, para o sinal do navegador. */
 export type PedidoEntrar = { email: string; codigo: string };
 export type RespostaEntrar = { nome: string };
+/** `POST /api/cliente/cadastro`: os dados do formulário, o código que chegou no e-mail e o aceite da Política de Privacidade. */
+export type PedidoDeCadastro = { dados: DadosDoCliente; codigo: string; aceite: true };
+/** `GET /api/cliente/conta` e a resposta de `POST /api/cliente/dados`: nada de categoria (o cliente não sabe que ela existe). */
+export type ContaDoCliente = { nome: string; dados: DadosDoCliente; alteradoEm: string };
+/** `POST /api/cliente/dados`: os dados novos (o e-mail e o CNPJ ficam como estão) e a versão que a tela abriu. */
+export type PedidoSalvarDados = { dados: DadosDoCliente; alteradoEm: string };
````

````diff
diff --git a/src/lib/api/cliente.ts b/src/lib/api/cliente.ts
index 21eae02..4e9959d 100644
--- a/src/lib/api/cliente.ts
+++ b/src/lib/api/cliente.ts
@@ -1,16 +1,17 @@
-import { lerEmail, nomeDeExibicao } from '../clientes/dados';
+import { lerEmail, nomeDeExibicao, normalizarDadosDoCliente } from '../clientes/dados';
 import { hashDoToken, hmacDoCodigo, lerCodigoDigitado, novoTokenDeSessao, sortearCodigo } from './acesso';
 import { apagarSessao, conferirCodigo, contarTentativas, faxinar, guardarCodigo, guardarSessao, registrarTentativas, type FinalidadeDoCodigo } from './acesso-no-banco';
 import type { BancoD1, Dependencias } from './ambiente';
 import { prepararBanco } from './banco';
-import { confirmarEmail, obterClientePorEmail } from './clientes-no-banco';
+import { lerDados } from './clientes';
+import { alterarCliente, apagarCliente, confirmarEmail, inserirCliente, obterClientePorEmail } from './clientes-no-banco';
 import { lerJson } from './corpo';
 import { enviarEmail } from './email';
-import { emailDoCodigoDeAcesso, emailDoCodigoDoCadastro, type ContextoDoEmail } from './emails-de-clientes';
+import { emailDeNovoPedido, emailDoCodigoDeAcesso, emailDoCodigoDoCadastro, type ContextoDoEmail } from './emails-de-clientes';
 import { exigirAmbiente, exigirJson, exigirOrigem, ipDoCliente } from './protecao';
 import { comTratamento, ErroApi, respostaJson, respostaVazia } from './respostas';
-import { cookieDeSaidaDoCliente, cookieDoCliente, tokenDoCookie } from './sessao-do-cliente';
-import type { RespostaEntrar } from './tipos';
+import { cookieDeSaidaDoCliente, cookieDoCliente, exigirSessaoDoCliente, tokenDoCookie } from './sessao-do-cliente';
+import type { ClienteDoPainel, ContaDoCliente, RespostaEntrar } from './tipos';
 import { conferirTurnstile } from './turnstile';
 
 /** Os limites contra abuso (spec da fase 8, §7.6), contados no banco: pedidos de código e de cadastro. */
@@ -21,6 +22,8 @@ const HORA_MS = 60 * 60 * 1000;
 const DIA_MS = 24 * HORA_MS;
 /** Um e-mail, um código e o token do Turnstile cabem com folga em 4 KB. */
 const LIMITE_DO_CORPO = 4 * 1024;
+/** Os dados de um cadastro cabem com folga em 8 KB, como no painel. */
+const LIMITE_DO_CADASTRO = 8 * 1024;
 
 const invalido = (mensagem: string) => new ErroApi(400, 'pedido-invalido', mensagem);
 const muitos = (mensagem: string) => new ErroApi(429, 'limite-de-tentativas', mensagem);
@@ -142,3 +145,67 @@ export function manipularSairDoCliente(request: Request, deps: Dependencias): Pr
     return respostaVazia(204, { 'set-cookie': cookieDeSaidaDoCliente() });
   });
 }
+
+/**
+ * `POST /api/cliente/cadastro`: `{ dados, codigo, aceite }` → 201 (spec §7.2). O código confirma o e-mail; só então o pedido
+ * fica guardado, pendente, e a loja recebe o aviso. Um e-mail que já tem cadastro (ou pedido em análise) é dito só depois do
+ * código, para não revelar nada a quem não é dono do e-mail.
+ */
+export function manipularPedirCadastro(request: Request, deps: Dependencias): Promise<Response> {
+  return comTratamento(async () => {
+    const corpo = await receberDoSite(request, LIMITE_DO_CADASTRO);
+    const db = await bancoDoCliente(deps, ['CLIENTE_SEGREDO']);
+    const dados = lerDados(corpo.dados);
+    if (corpo.aceite !== true) throw invalido('Marque que leu a Política de Privacidade e concorda com o uso dos dados.');
+    const { email } = normalizarDadosDoCliente(dados);
+    await exigirCodigo(deps, db, email, 'cadastro', corpo.codigo);
+    const existente = await obterClientePorEmail(db, email);
+    if (existente?.situacao === 'pendente') {
+      throw new ErroApi(409, 'cadastro-em-analise', 'Este e-mail já tem um pedido de cadastro em análise. A loja avisa por e-mail quando ele for aprovado.');
+    }
+    if (existente) throw new ErroApi(409, 'ja-cadastrado', 'Este e-mail já tem cadastro. Entre com ele.');
+    const cliente = await inserirCliente(db, { dados, situacao: 'pendente', categoria: null, emailConfirmado: true, agora: deps.agora() });
+    deps.adiar(enviarEmail(deps, emailDeNovoPedido(cliente.dados, contextoDoSite(request, deps))));
+    return respostaJson({ situacao: 'pendente' }, 201);
+  });
+}
+
+const contaDe = (cliente: ClienteDoPainel): ContaDoCliente => ({ nome: nomeDeExibicao(cliente.dados), dados: cliente.dados, alteradoEm: cliente.alteradoEm });
+
+/** `GET /api/cliente/conta`: os dados da conta para "Minha conta" e o pedido (spec §7.8). Nunca a categoria. */
+export function manipularConta(request: Request, deps: Dependencias): Promise<Response> {
+  return comTratamento(async () => {
+    const db = await bancoDoCliente(deps);
+    const { cliente } = await exigirSessaoDoCliente(request, deps, db);
+    return respostaJson(contaDe(cliente));
+  });
+}
+
+/**
+ * `POST /api/cliente/dados`: `{ dados, alteradoEm }` → a conta como ficou (spec §7.8). O e-mail e o CNPJ ficam como estão (só a
+ * loja muda). Se a loja mudou o cadastro depois que a tela abriu, 409: a tela recarrega antes de gravar por cima.
+ */
+export function manipularSalvarDados(request: Request, deps: Dependencias): Promise<Response> {
+  return comTratamento(async () => {
+    const corpo = await receberDoSite(request, LIMITE_DO_CADASTRO);
+    const db = await bancoDoCliente(deps);
+    const { cliente } = await exigirSessaoDoCliente(request, deps, db);
+    const versao = typeof corpo.alteradoEm === 'string' ? Date.parse(corpo.alteradoEm) : NaN;
+    if (Number.isNaN(versao)) throw invalido('Recarregue a página e tente de novo.');
+    const dados = lerDados({ ...(corpo.dados as object), email: cliente.dados.email, cnpj: cliente.dados.cnpj });
+    const alterado = await alterarCliente(db, cliente.id, dados, null, deps.agora(), versao);
+    if (!alterado) throw new ErroApi(409, 'situacao-mudou', 'Os seus dados mudaram em outra tela. Recarregue a página para ver os dados de agora.');
+    return respostaJson(contaDe(alterado));
+  });
+}
+
+/** `POST /api/cliente/excluir` → 204: apaga a conta na hora, com as sessões e os códigos (spec §7.9), e o cookie. */
+export function manipularExcluirConta(request: Request, deps: Dependencias): Promise<Response> {
+  return comTratamento(async () => {
+    exigirOrigem(request);
+    const db = await bancoDoCliente(deps);
+    const { cliente } = await exigirSessaoDoCliente(request, deps, db);
+    await apagarCliente(db, cliente.id);
+    return respostaVazia(204, { 'set-cookie': cookieDeSaidaDoCliente() });
+  });
+}
````

````diff
diff --git a/src/lib/api/roteador.ts b/src/lib/api/roteador.ts
index 9ec5472..e2feddf 100644
--- a/src/lib/api/roteador.ts
+++ b/src/lib/api/roteador.ts
@@ -1,6 +1,14 @@
 import type { Dependencias } from './ambiente';
 import { manipularBlob } from './blob';
-import { manipularEntrar, manipularPedirCodigo, manipularSairDoCliente } from './cliente';
+import {
+  manipularConta,
+  manipularEntrar,
+  manipularExcluirConta,
+  manipularPedirCadastro,
+  manipularPedirCodigo,
+  manipularSairDoCliente,
+  manipularSalvarDados,
+} from './cliente';
 import {
   manipularAprovarCliente,
   manipularBloquearCliente,
@@ -41,6 +49,10 @@ export const ROTAS = {
   'cliente/codigo': { metodo: 'POST', tratar: manipularPedirCodigo },
   'cliente/entrar': { metodo: 'POST', tratar: manipularEntrar },
   'cliente/sair': { metodo: 'POST', tratar: manipularSairDoCliente },
+  'cliente/cadastro': { metodo: 'POST', tratar: manipularPedirCadastro },
+  'cliente/conta': { metodo: 'GET', tratar: manipularConta },
+  'cliente/dados': { metodo: 'POST', tratar: manipularSalvarDados },
+  'cliente/excluir': { metodo: 'POST', tratar: manipularExcluirConta },
 } as const satisfies Record<string, Rota>;
 
 export type NomeDeRota = keyof typeof ROTAS;
````

`functions/api/cliente/cadastro.ts`:

````ts
import { dependenciasPadrao, type ContextoPages } from '../../../src/lib/api/ambiente';
import { ROTAS } from '../../../src/lib/api/roteador';

export const onRequestPost = (contexto: ContextoPages) =>
  ROTAS['cliente/cadastro'].tratar(contexto.request, dependenciasPadrao(contexto.env, contexto.waitUntil?.bind(contexto)));
````

`functions/api/cliente/conta.ts`:

````ts
import { dependenciasPadrao, type ContextoPages } from '../../../src/lib/api/ambiente';
import { ROTAS } from '../../../src/lib/api/roteador';

export const onRequestGet = (contexto: ContextoPages) =>
  ROTAS['cliente/conta'].tratar(contexto.request, dependenciasPadrao(contexto.env, contexto.waitUntil?.bind(contexto)));
````

`functions/api/cliente/dados.ts`:

````ts
import { dependenciasPadrao, type ContextoPages } from '../../../src/lib/api/ambiente';
import { ROTAS } from '../../../src/lib/api/roteador';

export const onRequestPost = (contexto: ContextoPages) =>
  ROTAS['cliente/dados'].tratar(contexto.request, dependenciasPadrao(contexto.env, contexto.waitUntil?.bind(contexto)));
````

`functions/api/cliente/excluir.ts`:

````ts
import { dependenciasPadrao, type ContextoPages } from '../../../src/lib/api/ambiente';
import { ROTAS } from '../../../src/lib/api/roteador';

export const onRequestPost = (contexto: ContextoPages) =>
  ROTAS['cliente/excluir'].tratar(contexto.request, dependenciasPadrao(contexto.env, contexto.waitUntil?.bind(contexto)));
````

- [ ] **Passo 4: rode e veja passar**

```bash
npx vitest run src/lib/api/conta-do-cliente.test.ts src/lib/api/independencia.test.ts src/lib/api/roteador.test.ts
npx tsc --noEmit
```

Esperado: `Test Files  3 passed (3)` e `Tests  60 passed (60)`; `tsc` sem saída.

- [ ] **Passo 5: commit**

```bash
git add functions src/lib/api
git commit -m "feat: pedir cadastro com o código no e-mail, e Minha conta na API: ver e alterar os dados (menos e-mail e CNPJ) e excluir a conta"
```

---

### Task 5: a Política de Privacidade e o roteiro de incidente

**Vêm antes do cadastro público (spec §7.9):**
- **Configurações** ganha a razão social e o CNPJ da loja:
  - os dois são opcionais;
  - o CNPJ, quando vem, tem de valer;
  - o rascunho guardado antes dos dois campos abre com eles vazios.
- **`/privacidade`** mostra o texto da §7.9 em português simples, sem falar em categorias. Sem razão social, a controladora aparece pelo nome da loja.
- **O rodapé** ganha o link "Política de privacidade".
- **`docs/operacao.md`** ganha a seção 12, "Incidente com dados de clientes":
  - conter, entender, comunicar e registrar;
  - comunicar a ANPD e os clientes em 3 dias úteis; a loja de pequeno porte tem o dobro, 6 dias úteis;
  - completar a comunicação em até 20 dias úteis;
  - guardar o registro por 5 anos.

  Os prazos são da Resolução CD/ANPD nº 15/2024, com o prazo em dobro da nº 2/2022, conferidos em 25/10/2026.

**Arquivos:**
- Modificar: `src/lib/conteudo/esquemas.ts`, `src/lib/conteudo/exemplo.ts`, `scripts/importar/curadoria.ts`, `src/lib/painel/rascunho.ts`, `src/componentes/painel/TelaDeConfiguracoes.tsx`, `src/componentes/layout/Rodape.tsx`, `docs/operacao.md`
- Criar: `src/componentes/clientes/PoliticaDePrivacidade.tsx` e `src/app/(site)/privacidade/page.tsx`
- Testes: criar `src/componentes/clientes/PoliticaDePrivacidade.test.tsx`; modificar `src/lib/conteudo/esquemas.test.ts`, `src/lib/painel/rascunho.test.ts`, `src/componentes/painel/TelaDeConfiguracoes.test.tsx`, `src/componentes/layout/Rodape.test.tsx` e `scripts/documentos.test.ts`

**Interfaces:**
- Produz:
  - `Config['loja'].razaoSocial` e `.cnpj`, texto vazio quando não vêm;
  - `PoliticaDePrivacidade({ loja })` e `DATA_DA_POLITICA` (`'25/10/2026'`).

- [ ] **Passo 1: escreva os testes**

`src/componentes/clientes/PoliticaDePrivacidade.test.tsx`:

````tsx
// @vitest-environment jsdom
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { conteudoExemplo } from '@/lib/conteudo/exemplo';
import { DATA_DA_POLITICA, PoliticaDePrivacidade } from './PoliticaDePrivacidade';

const LOJA = conteudoExemplo().config.loja;

describe('PoliticaDePrivacidade', () => {
  it('diz quem é a controladora, com a razão social e o CNPJ de Configurações, e o e-mail do canal de privacidade', () => {
    render(<PoliticaDePrivacidade loja={{ ...LOJA, razaoSocial: 'Pacce Indústria de Artefatos de Couro Ltda', cnpj: '11222333000181' }} />);
    expect(screen.getByRole('heading', { name: 'Política de privacidade', level: 1 })).toBeInTheDocument();
    expect(screen.getByText(`Atualizada em ${DATA_DA_POLITICA}`)).toBeInTheDocument();
    expect(screen.getByText(/^Pacce Indústria de Artefatos de Couro Ltda, CNPJ 11\.222\.333\/0001-81, Rua Fortunato Melotto/)).toBeInTheDocument();
    for (const link of screen.getAllByRole('link', { name: 'pacce@pacce.com.br' })) expect(link).toHaveAttribute('href', 'mailto:pacce@pacce.com.br');
  });

  it('sem razão social nem CNPJ em Configurações, a controladora aparece pelo nome da loja', () => {
    render(<PoliticaDePrivacidade loja={{ ...LOJA, razaoSocial: '', cnpj: '' }} />);
    expect(screen.getByText(/^Pacce Coleiras, Rua Fortunato Melotto/)).toBeInTheDocument();
  });

  it('tem o que a spec pede: dados, finalidade, base legal, quem processa, transferência, prazo, cookie, direitos e o backup de 7 dias', () => {
    const { container } = render(<PoliticaDePrivacidade loja={LOJA} />);
    const texto = container.textContent ?? '';
    for (const trecho of [
      'Não pedimos CPF, telefone nem data de nascimento.',
      'LGPD, art. 7º, V',
      'A Cloudflare hospeda o site e guarda os dados. O Resend envia os e-mails',
      'há transferência internacional dos dados',
      'Enquanto a conta existir.',
      'por até 7 dias',
      'Ele é estritamente necessário',
      'pode excluir a conta',
      'Autoridade Nacional de Proteção de Dados (ANPD)',
    ])
      expect(texto, trecho).toContain(trecho);
    expect(screen.getAllByRole('heading', { level: 2 }).map((h) => h.textContent)).toEqual([
      'Quem cuida dos seus dados',
      'Quando esta política vale',
      'Que dados guardamos',
      'Para que usamos',
      'Com quem os dados ficam',
      'Por quanto tempo',
      'Cookies e o que fica no seu navegador',
      'Seus direitos',
      'Segurança',
      'Mudanças nesta política',
    ]);
  });

  it('não conta que existem categorias de cliente (spec §3, anti-metas)', () => {
    const { container } = render(<PoliticaDePrivacidade loja={LOJA} />);
    expect(container.textContent).not.toMatch(/lojista|atacado|categoria/i);
  });
});
````

````diff
diff --git a/src/lib/conteudo/esquemas.test.ts b/src/lib/conteudo/esquemas.test.ts
index 79011f0..b7ac5da 100644
--- a/src/lib/conteudo/esquemas.test.ts
+++ b/src/lib/conteudo/esquemas.test.ts
@@ -74,6 +74,14 @@ describe('esquemaConfig', () => {
     expect(errado.error?.issues.map((i) => [i.path.join('.'), i.message])).toEqual([['loja.instagram', 'Formato do URL inválido']]);
   });
 
+  it('a razão social e o CNPJ da loja são opcionais (arquivos antigos não têm), e o CNPJ, quando vem, tem de valer', () => {
+    const { razaoSocial: _semRazao, cnpj: _semCnpj, ...lojaAntiga } = conteudoExemplo().config.loja;
+    expect(esquemaConfig.parse({ ...conteudoExemplo().config, loja: lojaAntiga }).loja).toMatchObject({ razaoSocial: '', cnpj: '' });
+    const com = (cnpj: string) => esquemaConfig.safeParse({ ...conteudoExemplo().config, loja: { ...conteudoExemplo().config.loja, cnpj } });
+    expect(com('11.222.333/0001-81').success).toBe(true);
+    expect(com('11.222.333/0001-82').error?.issues.map((i) => [i.path.join('.'), i.message])).toEqual([['loja.cnpj', 'CNPJ inválido. Confira os números e as letras.']]);
+  });
+
   it('o slogan é opcional: um arquivo antigo, sem o campo, vale com o slogan vazio', () => {
     const { slogan: _semSlogan, ...lojaAntiga } = conteudoExemplo().config.loja;
     const lido = esquemaConfig.parse({ ...conteudoExemplo().config, loja: lojaAntiga });
````

````diff
diff --git a/src/lib/painel/rascunho.test.ts b/src/lib/painel/rascunho.test.ts
index 8c3b2c9..fb46d66 100644
--- a/src/lib/painel/rascunho.test.ts
+++ b/src/lib/painel/rascunho.test.ts
@@ -53,6 +53,13 @@ describe('rascunho', () => {
     expect(conteudoDeTrabalho(base, novo).config.loja.slogan).toBe('Outro slogan');
   });
 
+  it('um rascunho guardado antes da razão social e do CNPJ da loja (fase 8b2) abre com os dois vazios', () => {
+    const { base, vazio } = cenario();
+    const { razaoSocial: _semRazao, cnpj: _semCnpj, ...lojaAntiga } = base.conteudo.config.loja;
+    const antigo = { ...vazio, globais: { config: { ...base.conteudo.config, loja: lojaAntiga } } } as unknown as Rascunho;
+    expect(conteudoDeTrabalho(base, antigo).config.loja).toMatchObject({ razaoSocial: '', cnpj: '', slogan: base.conteudo.config.loja.slogan });
+  });
+
   it('um rascunho guardado antes de a foto poder ser ligada a uma variante abre com a foto do produto todo, sem erro', () => {
     const conteudo = conteudoExemplo();
     const publicada = conteudo.produtos.find((p) => p.id === 'coleira-teste')!;
````

````diff
diff --git a/src/componentes/painel/TelaDeConfiguracoes.test.tsx b/src/componentes/painel/TelaDeConfiguracoes.test.tsx
index 1534b1c..a0720ed 100644
--- a/src/componentes/painel/TelaDeConfiguracoes.test.tsx
+++ b/src/componentes/painel/TelaDeConfiguracoes.test.tsx
@@ -50,6 +50,15 @@ describe('TelaDeConfiguracoes (spec §9.2)', () => {
     expect(screen.getByLabelText('Telefone (como aparece no site)')).toHaveValue('(49) 3555-0000');
   });
 
+  it('a razão social e o CNPJ da loja, para a Política de Privacidade; um CNPJ inválido aparece como erro no campo', async () => {
+    await abrir();
+    const loja = within(screen.getByRole('region', { name: 'A loja' }));
+    expect(loja.getByLabelText('Razão social')).toHaveAccessibleDescription(/Política de Privacidade/);
+    fireEvent.change(loja.getByLabelText('CNPJ da loja'), { target: { value: '11.222.333/0001-82' } });
+    expect(await loja.findByText('CNPJ inválido. Confira os números e as letras.')).toBeInTheDocument();
+    expect(loja.getByLabelText('CNPJ da loja')).toHaveAttribute('aria-invalid', 'true');
+  });
+
   it('mudar um campo altera só o arquivo de configurações', async () => {
     const { config, central } = await abrir();
     fireEvent.change(screen.getByLabelText('Telefone (como aparece no site)'), { target: { value: '(49) 3555-0000' } });
````

````diff
diff --git a/src/componentes/layout/Rodape.test.tsx b/src/componentes/layout/Rodape.test.tsx
index dc3925c..d9a019f 100644
--- a/src/componentes/layout/Rodape.test.tsx
+++ b/src/componentes/layout/Rodape.test.tsx
@@ -22,6 +22,11 @@ describe('Rodape', () => {
     expect(screen.queryByRole('heading', { name: 'Catálogo em PDF' })).toBeNull();
   });
 
+  it('leva à Política de Privacidade', () => {
+    render(<Rodape config={conteudoExemplo().config} pdfs={[]} />);
+    expect(screen.getByRole('link', { name: 'Política de privacidade' })).toHaveAttribute('href', '/privacidade');
+  });
+
   it('esconde a rede social que a loja não tem e mostra o slogan quando há', () => {
     const config = conteudoExemplo().config;
     render(<Rodape config={{ ...config, loja: { ...config.loja, instagram: '', facebook: '', slogan: 'Procurando fazer melhor' } }} pdfs={[]} />);
````

````diff
diff --git a/scripts/documentos.test.ts b/scripts/documentos.test.ts
index 4d827a1..5dc522a 100644
--- a/scripts/documentos.test.ts
+++ b/scripts/documentos.test.ts
@@ -108,3 +108,12 @@ describe('docs/operacao.md, 11.2 (Resend)', () => {
     expect(aviso).toContain('`/entrar`');
   });
 });
+
+describe('docs/operacao.md, 12 (incidente com dados de clientes)', () => {
+  it('está no ar antes do cadastro público (spec §7.9), com os passos, os prazos da ANPD e o registro de 5 anos', () => {
+    const secao = ler('docs/operacao.md').split('## 12. Incidente com dados de clientes')[1] ?? '';
+    for (const trecho of ['**Conter, na hora.**', 'DELETE FROM sessoes;', '3 dias úteis', '**6 dias úteis**', '20 dias úteis', '**5 anos**', 'Resolução CD/ANPD nº 15/2024', 'Resolução CD/ANPD nº 2/2022'])
+      expect(secao, trecho).toContain(trecho);
+    expect(ler('docs/operacao.md')).toContain('12. [Incidente com dados de clientes](#12-incidente-com-dados-de-clientes)');
+  });
+});
````

- [ ] **Passo 2: rode e veja falhar**

```bash
npx vitest run scripts/documentos.test.ts src/componentes/clientes/PoliticaDePrivacidade.test.tsx src/componentes/layout/Rodape.test.tsx src/componentes/painel/TelaDeConfiguracoes.test.tsx src/lib/conteudo/esquemas.test.ts src/lib/painel/rascunho.test.ts
```

Esperado: `Test Files  6 failed (6)` e `Tests  5 failed | 70 passed (75)`: `PoliticaDePrivacidade.test.tsx` não carrega, e falham os campos novos, o link do rodapé e a seção 12 da operação.

- [ ] **Passo 3: os campos de Configurações, a Política, o rodapé e o roteiro de incidente**

````diff
diff --git a/src/lib/conteudo/esquemas.ts b/src/lib/conteudo/esquemas.ts
index dcb1d09..8723960 100644
--- a/src/lib/conteudo/esquemas.ts
+++ b/src/lib/conteudo/esquemas.ts
@@ -1,4 +1,5 @@
 import { z } from 'zod';
+import { cnpjValido } from '../pedido/cnpj';
 
 z.config(z.locales.pt());
 
@@ -105,6 +106,13 @@ export const esquemaConfig = z.object({
     facebook: linkOpcional,
     /** Frase da marca no rodapé do site e na contracapa do PDF; vazia, não aparece. Arquivos antigos não têm o campo. */
     slogan: z.string().default(''),
+    /** Quem cuida dos dados dos clientes, na Política de Privacidade (fase 8b2). Arquivos antigos não têm os dois campos. */
+    razaoSocial: z.string().trim().default(''),
+    cnpj: z
+      .string()
+      .trim()
+      .default('')
+      .refine((cnpj) => cnpj === '' || cnpjValido(cnpj), 'CNPJ inválido. Confira os números e as letras.'),
   }),
   catalogo: z.object({
     edicao: textoObrigatorio,
````

````diff
diff --git a/src/lib/conteudo/exemplo.ts b/src/lib/conteudo/exemplo.ts
index 3a1f283..6560314 100644
--- a/src/lib/conteudo/exemplo.ts
+++ b/src/lib/conteudo/exemplo.ts
@@ -53,6 +53,8 @@ export function conteudoExemplo(): Conteudo {
         instagram: '',
         facebook: '',
         slogan: 'Procurando fazer melhor',
+        razaoSocial: '',
+        cnpj: '',
       },
       catalogo: {
         edicao: '2026',
````

````diff
diff --git a/scripts/importar/curadoria.ts b/scripts/importar/curadoria.ts
index 5ed4a10..c0e5c28 100644
--- a/scripts/importar/curadoria.ts
+++ b/scripts/importar/curadoria.ts
@@ -118,6 +118,8 @@ export const curadoria: Curadoria = {
       instagram: '',
       facebook: '',
       slogan: 'Procurando fazer melhor',
+      razaoSocial: '',
+      cnpj: '',
     },
     catalogo: {
       edicao: '2026',
````

````diff
diff --git a/src/lib/painel/rascunho.ts b/src/lib/painel/rascunho.ts
index f019d93..3f3a4df 100644
--- a/src/lib/painel/rascunho.ts
+++ b/src/lib/painel/rascunho.ts
@@ -62,10 +62,13 @@ export function fotosEmUso(conteudo: Conteudo): Set<string> {
 
 /**
  * O rascunho volta do IndexedDB como foi gravado, sem passar pelo esquema: um guardado antes de um campo opcional existir
- * (o slogan, da fase 7a) não o traz, e o `Config` promete `slogan: string`. Aqui o campo que falta ganha o padrão do esquema.
+ * (o slogan, da fase 7a; a razão social e o CNPJ, da 8b2) não o traz, e o `Config` promete texto. Aqui o campo que falta ganha o
+ * padrão do esquema.
  */
 function configDoRascunho(config: Config): Config {
-  return config.loja.slogan === undefined ? { ...config, loja: { ...config.loja, slogan: '' } } : config;
+  const { slogan = '', razaoSocial = '', cnpj = '' } = config.loja as Partial<Config['loja']>;
+  if (config.loja.slogan === slogan && config.loja.razaoSocial === razaoSocial && config.loja.cnpj === cnpj) return config;
+  return { ...config, loja: { ...config.loja, slogan, razaoSocial, cnpj } };
 }
 
 /** O catálogo como o painel o mostra: a base publicada com as alterações do rascunho por cima. */
````

````diff
diff --git a/src/componentes/painel/TelaDeConfiguracoes.tsx b/src/componentes/painel/TelaDeConfiguracoes.tsx
index 2796e83..f35f239 100644
--- a/src/componentes/painel/TelaDeConfiguracoes.tsx
+++ b/src/componentes/painel/TelaDeConfiguracoes.tsx
@@ -22,6 +22,8 @@ const CAMPOS_DA_LOJA: CampoDeTexto[] = [
   { caminho: 'loja.instagram', rotulo: 'Link do Instagram', dica: 'O endereço completo, começando por https://. Deixe vazio se a loja não tiver.', inputMode: 'url' },
   { caminho: 'loja.facebook', rotulo: 'Link do Facebook', dica: 'O endereço completo, começando por https://. Deixe vazio se a loja não tiver.', inputMode: 'url' },
   { caminho: 'loja.slogan', rotulo: 'Slogan (opcional)', dica: 'Aparece no rodapé do site e na contracapa do PDF. Vazio, não aparece.' },
+  { caminho: 'loja.razaoSocial', rotulo: 'Razão social', dica: 'Aparece na Política de Privacidade do site, como a empresa que cuida dos dados dos clientes.' },
+  { caminho: 'loja.cnpj', rotulo: 'CNPJ da loja', dica: 'Também aparece na Política de Privacidade.' },
 ];
 
 const CAMPOS_DO_CATALOGO: CampoDeTexto[] = [
````

`src/componentes/clientes/PoliticaDePrivacidade.tsx`:

````tsx
import type { ReactNode } from 'react';
import type { Config } from '@/lib/conteudo/esquemas';
import { formatarCnpj } from '@/lib/pedido/cnpj';

/** A data desta versão da Política: muda junto com o texto (spec da fase 8, §7.9). */
export const DATA_DA_POLITICA = '25/10/2026';

function Secao({ titulo, children }: { titulo: string; children: ReactNode }) {
  return (
    <section className="mt-8">
      <h2 className="texto-secao text-2xl text-marinho">{titulo}</h2>
      <div className="mt-2 space-y-3 leading-relaxed">{children}</div>
    </section>
  );
}

/**
 * A Política de Privacidade da área do cliente (spec §7.9), em português simples. Proposta do agente, aceita pelo João; não é
 * parecer jurídico, e a spec recomenda que o advogado ou o contador da loja a revise. A razão social e o CNPJ vêm de
 * Configurações; sem eles, aparece o nome da loja.
 */
export function PoliticaDePrivacidade({ loja }: { loja: Config['loja'] }) {
  const controladora = [loja.razaoSocial.trim() || loja.nome, loja.cnpj.trim() ? `CNPJ ${formatarCnpj(loja.cnpj)}` : null].filter(Boolean).join(', ');
  const email = (
    <a className="font-semibold text-marinho underline" href={`mailto:${loja.email}`}>
      {loja.email}
    </a>
  );
  return (
    <article className="max-w-[70ch]">
      <h1 className="texto-display text-[clamp(2.25rem,6vw,4rem)] text-marinho">Política de privacidade</h1>
      <p className="mt-2 font-mono text-xs uppercase text-cinza">Atualizada em {DATA_DA_POLITICA}</p>

      <Secao titulo="Quem cuida dos seus dados">
        <p>
          {controladora}, {loja.endereco}. É a controladora dos dados pessoais da área do cliente do catálogo online, como diz a Lei Geral de
          Proteção de Dados (LGPD). Para falar sobre privacidade, escreva para {email}.
        </p>
      </Secao>

      <Secao titulo="Quando esta política vale">
        <p>
          Para quem pede cadastro ou tem conta no catálogo online. Quem só olha o catálogo e manda o pedido pelo WhatsApp sem entrar não tem
          nenhum dado guardado pelo site: o pedido em montagem fica só no navegador da pessoa.
        </p>
      </Secao>

      <Secao titulo="Que dados guardamos">
        <p>
          Os do cadastro da empresa: razão social, nome fantasia, CNPJ, nome do contato, e-mail e endereço. Não pedimos CPF, telefone nem data
          de nascimento.
        </p>
        <p>
          Também guardamos a data do pedido de cadastro e de cada entrada no site e, por até um dia, um registro de cada pedido de código
          (o e-mail e o endereço de internet), para impedir abuso.
        </p>
      </Secao>

      <Secao titulo="Para que usamos">
        <p>
          Para analisar o pedido de cadastro, para reconhecer você quando entra (com um código mandado ao seu e-mail), para mostrar os preços
          combinados com a loja e para preencher os dados da empresa nos pedidos. Não usamos os dados para propaganda.
        </p>
        <p>A base legal é a execução de contrato e dos procedimentos que vêm antes dele, a pedido do titular (LGPD, art. 7º, V).</p>
      </Secao>

      <Secao titulo="Com quem os dados ficam">
        <p>
          A Cloudflare hospeda o site e guarda os dados. O Resend envia os e-mails (os códigos e os avisos do cadastro). As duas empresas têm
          servidores fora do Brasil, então há transferência internacional dos dados. Não vendemos nem passamos os dados para mais ninguém.
        </p>
      </Secao>

      <Secao titulo="Por quanto tempo">
        <p>
          Enquanto a conta existir. Um pedido de cadastro recusado é apagado na hora. Os códigos valem 30 minutos e a entrada no site, 6
          meses; vencidos, são apagados.
        </p>
        <p>
          Quando a conta é excluída, por você em Minha conta ou pela loja, tudo é apagado na hora. As cópias de segurança automáticas do banco
          de dados ainda guardam os dados por até 7 dias, e depois eles somem.
        </p>
      </Secao>

      <Secao titulo="Cookies e o que fica no seu navegador">
        <p>
          O site usa um cookie só, o da entrada, e só depois que você entra. Ele é estritamente necessário: sem ele, o site não sabe que você
          entrou. Não há cookies de propaganda nem de estatística.
        </p>
        <p>O navegador também guarda o pedido em montagem e, depois de entrar, o nome da empresa, para mostrar no alto da página.</p>
      </Secao>

      <Secao titulo="Seus direitos">
        <p>
          Em Minha conta, você vê e corrige os dados da empresa (o e-mail e o CNPJ, a loja corrige para você) e pode excluir a conta. Para
          pedir uma cópia dos dados, uma correção, a exclusão ou qualquer informação sobre eles, escreva para {email}.
        </p>
        <p>Você também pode reclamar à Autoridade Nacional de Proteção de Dados (ANPD).</p>
      </Secao>

      <Secao titulo="Segurança">
        <p>
          Os códigos e as entradas ficam guardados de um jeito que nem quem lê o banco de dados consegue usar. Só quem entra no painel da loja,
          com a senha, vê os dados dos clientes.
        </p>
      </Secao>

      <Secao titulo="Mudanças nesta política">
        <p>Se esta política mudar, a data no começo da página muda junto.</p>
      </Secao>
    </article>
  );
}
````

`src/app/(site)/privacidade/page.tsx`:

````tsx
import type { Metadata } from 'next';
import { PoliticaDePrivacidade } from '@/componentes/clientes/PoliticaDePrivacidade';
import { obterConteudo } from '@/lib/conteudo/carregar';
import { metadadosDaPagina, textosDoSite } from '@/lib/site/metadados';

export function generateMetadata(): Metadata {
  const textos = textosDoSite(obterConteudo().config);
  return metadadosDaPagina(
    { titulo: 'Política de privacidade', descricao: `Como a ${textos.nome} cuida dos dados da área do cliente do catálogo online.`, caminho: '/privacidade', imagem: null },
    textos,
  );
}

export default function Privacidade() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
      <PoliticaDePrivacidade loja={obterConteudo().config.loja} />
    </div>
  );
}
````

````diff
diff --git a/src/componentes/layout/Rodape.tsx b/src/componentes/layout/Rodape.tsx
index 63e2816..bd44965 100644
--- a/src/componentes/layout/Rodape.tsx
+++ b/src/componentes/layout/Rodape.tsx
@@ -1,3 +1,4 @@
+import Link from 'next/link';
 import type { Config } from '@/lib/conteudo/esquemas';
 import type { PdfIndice } from '@/lib/conteudo/indice';
 import { urlDoPdf } from '@/lib/pdf/menu';
@@ -87,6 +88,13 @@ export function Rodape({ config, pdfs }: { config: Config; pdfs: PdfIndice[] })
           </section>
         ) : null}
       </div>
+      <div className="border-t border-papel/20">
+        <p className="mx-auto max-w-7xl px-4 text-xs sm:px-6">
+          <Link href="/privacidade" className="inline-flex min-h-11 items-center hover:underline">
+            Política de privacidade
+          </Link>
+        </p>
+      </div>
     </footer>
   );
 }
````

````diff
diff --git a/docs/operacao.md b/docs/operacao.md
index 38cac91..367dde8 100644
--- a/docs/operacao.md
+++ b/docs/operacao.md
@@ -19,6 +19,7 @@ Nada aqui pede programação. Os comandos rodam na pasta do projeto, num termina
 9. [CPU das Functions e as iterações da senha](#9-cpu-das-functions-e-as-iterações-da-senha)
 10. [Problemas comuns](#10-problemas-comuns)
 11. [Área do cliente](#11-área-do-cliente)
+12. [Incidente com dados de clientes](#12-incidente-com-dados-de-clientes)
 
 ## 1. Como o catálogo funciona
 
@@ -336,3 +337,22 @@ Depende de mexer no DNS de `pacce.com.br`. Até lá, aprovar, cadastrar e recusa
 5. **API Keys** → **Create API Key** → nome `catalogo`, permissão *Sending access*, domínio `pacce.com.br` → copie a chave (começa com `re_`). **Não cole a chave em conversa, e-mail ou print.**
 6. No projeto da Cloudflare: **Settings** → **Variables and Secrets** → **Production** → **Add** → `RESEND_API_KEY`, tipo *Secret*, com a chave → **Save** → **Retry deployment** (passo 3 da seção 11.1).
 7. **Confira:** o aviso "Os e-mails ainda não estão ligados" some da tela Clientes. Cadastre um cliente de teste com o seu próprio e-mail: o e-mail de boas-vindas chega em até um minuto (olhe também o spam), de `Pacce Coleiras <catalogo@pacce.com.br>`, e a resposta vai para o e-mail da loja em **Configurações**. Depois, exclua o cliente de teste.
+
+## 12. Incidente com dados de clientes
+
+Um incidente é qualquer acesso, perda ou vazamento dos dados dos clientes que não devia ter acontecido. Por exemplo: a senha do painel ou a conta da Cloudflare nas mãos de outra pessoa, ou um e-mail com os dados de um cliente mandado para outro.
+
+1. **Conter, na hora.**
+   - Troque a senha do painel e o `SESSAO_SEGREDO` (seção 5): quem estava no painel sai.
+   - Se o problema foi no acesso dos clientes, troque também o `CLIENTE_SEGREDO` (seção 11): os códigos já pedidos param de valer.
+   - Para tirar todos os clientes do site de uma vez, abra o banco `catalogo-clientes` na Cloudflare → **Console** e rode `DELETE FROM sessoes;`.
+   - Um cliente em especial: **Bloquear acesso** na ficha dele, na tela Clientes.
+2. **Entender:** quais dados, de quantos clientes, desde quando e como. Anote tudo, com as datas.
+3. **Comunicar, se o incidente puder trazer risco ou dano relevante aos clientes:**
+   - Comunique a ANPD, pelo formulário do site dela, e os clientes afetados, por e-mail.
+   - O prazo é de 3 dias úteis a partir de quando a loja soube. Por ser de pequeno porte, a loja tem o dobro: **6 dias úteis**.
+   - A comunicação pode ser completada depois, em até 20 dias úteis.
+   - Diga o que aconteceu, quais dados foram afetados, o que a loja já fez e o que o cliente pode fazer.
+4. **Registrar:** guarde o registro do incidente por pelo menos **5 anos**, mesmo quando não precisar comunicar. Anote o que houve, o que foi feito, se foi comunicado e por quê.
+
+Os prazos são os da Resolução CD/ANPD nº 15/2024, com o prazo em dobro que a Resolução CD/ANPD nº 2/2022 dá às empresas de pequeno porte. Eles foram conferidos em 25/10/2026: confira a versão em vigor no site da ANPD e, se puder, com o advogado ou o contador da loja.
````

- [ ] **Passo 4: rode e veja passar**

```bash
npx vitest run scripts/documentos.test.ts src/componentes/clientes/PoliticaDePrivacidade.test.tsx src/componentes/layout/Rodape.test.tsx src/componentes/painel/TelaDeConfiguracoes.test.tsx src/lib/conteudo/esquemas.test.ts src/lib/painel/rascunho.test.ts
npx tsc --noEmit
```

Esperado: `Test Files  6 passed (6)` e `Tests  79 passed (79)`; `tsc` sem saída.

- [ ] **Passo 5: commit**

```bash
git add src scripts docs
git commit -m "feat: Política de Privacidade no site (com a razão social e o CNPJ da loja, de Configurações) e o roteiro de incidente com dados de clientes"
```

---

### Task 6: o site sabe quem entrou, e o "Entrar" no cabeçalho

**O sinal no navegador (`sinal.ts`):**
- fica no `localStorage` (`pc-cliente-v1`), só com o nome;
- sem localStorage, vive só na página;
- um sinal estragado vale como "não entrou".

**A API do site (`api-do-site.ts`):** reaproveita o `pedirNaApi` do painel.
- entrar e salvar gravam o sinal;
- sair, excluir e qualquer 401 o apagam.

**A chave (`area.ts`):** `chaveDoTurnstile()` lê a `NEXT_PUBLIC_TURNSTILE_SITE_KEY` no build. `caminhoDeVolta` aceita só um caminho do próprio site, fora de `/admin`, `/entrar` e `/cadastro`.

**`VerificacaoContraRobos`:**
- carrega o script do Turnstile uma vez, só nas páginas que mandam e-mail, em português;
- com a chave de teste, não carrega nada e entrega o token de teste.

**`EntradaDoCliente`:**
- quem não entrou vê "Entrar", com `?voltar=` para a página de onde saiu;
- quem entrou vê o nome, com "Minha conta" e "Sair";
- na variante `menu`, as mesmas opções viram itens do menu do celular.

**O cabeçalho:**
- só tem o acesso com `areaDoCliente`;
- no computador, ele fica na barra;
- no celular, vai para dentro do menu, que passa a se chamar "Menu".

  O motivo: no protótipo, em 320 px e com itens no pedido, o "Entrar" na barra espremia o logo para 13 px, e o e2e de `celular.spec.ts` falhou.

**Também nesta tarefa:**
- **`_headers`:** `/entrar`, `/cadastro` e `/conta` ganham `X-Robots-Tag: noindex`.
- **O build de teste** passa a ligar a área com a chave `teste-local`.

**Arquivos:**
- Criar:
  - `src/lib/clientes/sinal.ts`, `src/lib/clientes/api-do-site.ts`, `src/lib/clientes/area.ts`;
  - `src/lib/clientes/teste-site.ts` (o ajudante dos testes das telas);
  - `src/componentes/clientes/VerificacaoContraRobos.tsx` e `src/componentes/clientes/EntradaDoCliente.tsx`.
- Modificar: `src/componentes/layout/Cabecalho.tsx`, `src/componentes/layout/MenuCelular.tsx`, `src/componentes/layout/MoldeDoSite.tsx`, `public/_headers` e `scripts/build-de-teste.ts`.
- Testes:
  - criar `src/lib/clientes/sinal.test.ts`, `src/lib/clientes/area.test.ts`, `src/lib/clientes/api-do-site.test.ts`, `src/componentes/clientes/EntradaDoCliente.test.tsx` e `src/componentes/clientes/VerificacaoContraRobos.test.tsx`;
  - modificar `src/componentes/layout/Cabecalho.test.tsx` e `src/lib/site/cabecalhos.test.ts`.

**Interfaces:**
- Consome: as rotas das Tasks 3 e 4; `pedirNaApi`, `lerJsonDaApi`, `ErroDaApi` e `Buscar` (`src/lib/painel/api.ts`); `CHAVE_DO_TURNSTILE_DE_TESTE` e `TOKEN_DO_TURNSTILE_DE_TESTE` (Task 2).
- Produz:
  - em `sinal.ts`: `CHAVE_DO_SINAL`, `Sinal`, `ArmazemDoSinal`, `criarArmazemDoSinal(obter)` e `armazemDoSinal`;
  - em `api-do-site.ts`: `ApiDoSite` (`pedirCodigo`, `entrar`, `sair`, `pedirCadastro`, `conta`, `salvarDados`, `excluirConta`), `criarApiDoSite(buscar?, sinal?)` e o `ErroDaApi`, reexportado;
  - em `area.ts`: `chaveDoTurnstile(env?)`, `areaDoClienteLigada()` e `caminhoDeVolta(voltar)`;
  - os componentes `VerificacaoContraRobos({ chave, aoMudar })`, `EntradaDoCliente({ api?, variante? })`, `Cabecalho({ …, areaDoCliente? })` e `MenuCelular({ …, rotulo? })`;
  - em `teste-site.ts`: `criarSiteDeTeste(extras?)`, com `buscar`, `sinal`, `api` e os atalhos da Task 3.

- [ ] **Passo 1: escreva os testes**

`src/lib/clientes/sinal.test.ts`:

````ts
// @vitest-environment jsdom
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { CHAVE_DO_SINAL, criarArmazemDoSinal } from './sinal';

beforeEach(() => localStorage.clear());

describe('o sinal de quem entrou', () => {
  it('quem não entrou não tem sinal; entrar grava só o nome; sair apaga', () => {
    const sinal = criarArmazemDoSinal(() => localStorage);
    expect(sinal.obter()).toBeNull();
    sinal.gravar('Boa Vista Agro');
    expect(sinal.obter()).toEqual({ nome: 'Boa Vista Agro' });
    expect(localStorage.getItem(CHAVE_DO_SINAL)).toBe('{"nome":"Boa Vista Agro"}');
    sinal.apagar();
    expect([sinal.obter(), localStorage.getItem(CHAVE_DO_SINAL)]).toEqual([null, null]);
    expect(sinal.obterServidor()).toBeNull();
  });

  it('um sinal estragado no navegador vale como "não entrou"', () => {
    for (const texto of ['{', '{"nome":""}', '{"nome":42}', 'null']) {
      localStorage.setItem(CHAVE_DO_SINAL, texto);
      expect([texto, criarArmazemDoSinal(() => localStorage).obter()]).toEqual([texto, null]);
    }
  });

  it('avisa quem assina, também quando outra aba entra ou sai', () => {
    const sinal = criarArmazemDoSinal(() => localStorage);
    const ouvinte = vi.fn();
    const cancelar = sinal.assinar(ouvinte);
    sinal.gravar('Loja');
    localStorage.setItem(CHAVE_DO_SINAL, '{"nome":"Outra aba"}');
    window.dispatchEvent(new StorageEvent('storage', { key: CHAVE_DO_SINAL }));
    expect(sinal.obter()).toEqual({ nome: 'Outra aba' });
    expect(ouvinte).toHaveBeenCalledTimes(2);
    cancelar();
  });

  it('sem localStorage (modo privado), o sinal vive só na página e nada quebra', () => {
    const sinal = criarArmazemDoSinal(() => {
      throw new Error('SecurityError');
    });
    sinal.gravar('Loja');
    expect(sinal.obter()).toEqual({ nome: 'Loja' });
    sinal.apagar();
    expect(sinal.obter()).toBeNull();
  });
});
````

`src/lib/clientes/area.test.ts`:

````ts
import { describe, expect, it } from 'vitest';
import { caminhoDeVolta, chaveDoTurnstile } from './area';

describe('a área do cliente no site', () => {
  it('só fica ligada com a chave pública do Turnstile no build', () => {
    expect(chaveDoTurnstile({})).toBeNull();
    expect(chaveDoTurnstile({ NEXT_PUBLIC_TURNSTILE_SITE_KEY: '  ' })).toBeNull();
    expect(chaveDoTurnstile({ NEXT_PUBLIC_TURNSTILE_SITE_KEY: ' 0x4AAAA ' })).toBe('0x4AAAA');
  });

  it('depois de entrar, volta só para uma página do próprio site; o resto vai para Minha conta', () => {
    expect(caminhoDeVolta('/p/coleira?ref=12')).toBe('/p/coleira?ref=12');
    expect(caminhoDeVolta('/pedido')).toBe('/pedido');
    for (const voltar of [null, undefined, '', 'https://outro.site', '//outro.site', '/\\outro', '/admin', '/admin/clientes', '/entrar', '/cadastro?x=1', '/conta\n'])
      expect([voltar, caminhoDeVolta(voltar)]).toEqual([voltar, '/conta']);
  });
});
````

`src/lib/clientes/api-do-site.test.ts`:

````ts
import { describe, expect, it } from 'vitest';
import { mudarSituacao } from '../api/clientes-no-banco';
import { TOKEN_DO_TURNSTILE_DE_TESTE } from './turnstile';
import { ErroDaApi } from './api-do-site';
import { criarSiteDeTeste } from './teste-site';

const EMAIL = 'compras@boavista.com.br';

describe('a API do cliente no site', () => {
  it('entrar grava o sinal com o nome; a conta vem sem categoria; sair apaga o sinal e o cookie', async () => {
    const site = await criarSiteDeTeste();
    await site.cadastrar();
    await site.api.pedirCodigo({ email: EMAIL, finalidade: 'entrar', turnstile: TOKEN_DO_TURNSTILE_DE_TESTE });
    expect(await site.api.entrar(EMAIL, (await site.ultimoCodigo(EMAIL))!)).toEqual({ nome: 'Boa Vista Agro' });
    expect(site.sinal.obter()).toEqual({ nome: 'Boa Vista Agro' });
    expect((await site.api.conta()).nome).toBe('Boa Vista Agro');
    await site.api.sair();
    expect([site.sinal.obter(), site.cookieDoNavegador()]).toEqual([null, '']);
  });

  it('um 401 (a loja bloqueou, ou a sessão acabou) apaga o sinal, e o erro chega à tela', async () => {
    const site = await criarSiteDeTeste();
    const cliente = await site.cadastrar();
    await site.api.pedirCodigo({ email: EMAIL, finalidade: 'entrar', turnstile: TOKEN_DO_TURNSTILE_DE_TESTE });
    await site.api.entrar(EMAIL, (await site.ultimoCodigo(EMAIL))!);
    await mudarSituacao(site.banco, cliente.id, 'ativo', 'bloqueado', null, site.deps.agora());
    const erro = await site.api.conta().catch((e: unknown) => e);
    expect([(erro as ErroDaApi).status, site.sinal.obter()]).toEqual([401, null]);
  });

  it('salvar os dados atualiza o nome do sinal; excluir a conta apaga o sinal', async () => {
    const site = await criarSiteDeTeste();
    await site.cadastrar();
    await site.api.pedirCodigo({ email: EMAIL, finalidade: 'entrar', turnstile: TOKEN_DO_TURNSTILE_DE_TESTE });
    await site.api.entrar(EMAIL, (await site.ultimoCodigo(EMAIL))!);
    const conta = await site.api.conta();
    await site.api.salvarDados({ ...conta.dados, nomeFantasia: 'Boa Vista Nova' }, conta.alteradoEm);
    expect(site.sinal.obter()).toEqual({ nome: 'Boa Vista Nova' });
    await site.api.excluirConta();
    expect(site.sinal.obter()).toBeNull();
  });
});
````

`src/componentes/clientes/EntradaDoCliente.test.tsx`:

````tsx
// @vitest-environment jsdom
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { ApiDoSite } from '@/lib/clientes/api-do-site';
import { armazemDoSinal } from '@/lib/clientes/sinal';
import { EntradaDoCliente } from './EntradaDoCliente';

const empurrar = vi.fn();
let caminho = '/p/coleira-dupla-de-polipropileno';
vi.mock('next/navigation', () => ({ usePathname: () => caminho, useRouter: () => ({ push: empurrar }) }));

beforeEach(() => {
  localStorage.clear();
  act(() => armazemDoSinal.apagar());
  empurrar.mockClear();
  caminho = '/p/coleira-dupla-de-polipropileno';
});

describe('EntradaDoCliente', () => {
  it('quem não entrou vê "Entrar", que volta para a página de onde saiu', () => {
    render(<EntradaDoCliente />);
    expect(screen.getByRole('link', { name: 'Entrar' })).toHaveAttribute('href', '/entrar?voltar=%2Fp%2Fcoleira-dupla-de-polipropileno');
  });

  it('na página inicial e nas da própria área, "Entrar" não leva o voltar', () => {
    for (const atual of ['/', '/entrar', '/cadastro', '/conta']) {
      caminho = atual;
      const { unmount } = render(<EntradaDoCliente />);
      expect([atual, screen.getByRole('link', { name: 'Entrar' }).getAttribute('href')]).toEqual([atual, '/entrar']);
      unmount();
    }
  });

  it('quem entrou vê o nome da empresa, com "Minha conta" e "Sair"; sair chama a API e volta ao início', async () => {
    act(() => armazemDoSinal.gravar('Boa Vista Agro'));
    const sair = vi.fn(async () => act(() => armazemDoSinal.apagar()));
    render(<EntradaDoCliente api={{ sair } as unknown as ApiDoSite} />);
    expect(screen.getByLabelText('Conta de Boa Vista Agro')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Minha conta' })).toHaveAttribute('href', '/conta');
    fireEvent.click(screen.getByRole('button', { name: 'Sair' }));
    await waitFor(() => expect(empurrar).toHaveBeenCalledWith('/'));
    expect(sair).toHaveBeenCalled();
    expect(screen.getByRole('link', { name: 'Entrar' })).toBeInTheDocument();
  });

  it('sem rede, "Sair" apaga o sinal do mesmo jeito', async () => {
    act(() => armazemDoSinal.gravar('Boa Vista Agro'));
    render(<EntradaDoCliente api={{ sair: () => Promise.reject(new Error('rede')) } as unknown as ApiDoSite} />);
    fireEvent.click(screen.getByRole('button', { name: 'Sair' }));
    await waitFor(() => expect(screen.getByRole('link', { name: 'Entrar' })).toBeInTheDocument());
    expect(armazemDoSinal.obter()).toBeNull();
  });

  it('no menu do celular, as mesmas opções viram itens: "Entrar", ou o nome com "Minha conta" e "Sair"', () => {
    const { unmount } = render(<EntradaDoCliente variante="menu" />);
    expect(screen.getByRole('link', { name: 'Entrar' })).toHaveAttribute('href', '/entrar?voltar=%2Fp%2Fcoleira-dupla-de-polipropileno');
    unmount();
    act(() => armazemDoSinal.gravar('Boa Vista Agro'));
    render(<EntradaDoCliente variante="menu" />);
    expect(screen.getByText('Boa Vista Agro')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Minha conta' })).toHaveAttribute('href', '/conta');
    expect(screen.getByRole('button', { name: 'Sair' })).toBeInTheDocument();
  });
});
````

`src/componentes/clientes/VerificacaoContraRobos.test.tsx`:

````tsx
// @vitest-environment jsdom
import { render } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { CHAVE_DO_TURNSTILE_DE_TESTE, TOKEN_DO_TURNSTILE_DE_TESTE } from '@/lib/clientes/turnstile';
import { VerificacaoContraRobos } from './VerificacaoContraRobos';

afterEach(() => {
  document.head.querySelectorAll('script').forEach((s) => s.remove());
  delete window.turnstile;
});

describe('VerificacaoContraRobos', () => {
  it('com a chave de teste, entrega o token de teste na hora e não carrega nada da Cloudflare', () => {
    const aoMudar = vi.fn();
    const { container } = render(<VerificacaoContraRobos chave={CHAVE_DO_TURNSTILE_DE_TESTE} aoMudar={aoMudar} />);
    expect(aoMudar).toHaveBeenCalledWith(TOKEN_DO_TURNSTILE_DE_TESTE);
    expect(container).toBeEmptyDOMElement();
    expect(document.head.querySelector('script')).toBeNull();
  });

  it('com a chave de verdade, carrega o script do Turnstile e desenha o widget, que entrega o token, em português', async () => {
    const aoMudar = vi.fn();
    const render_ = vi.fn((_alvo: HTMLElement, opcoes: Record<string, unknown>) => {
      (opcoes.callback as (t: string) => void)('token-de-verdade');
      return 'widget-1';
    });
    const { unmount } = render(<VerificacaoContraRobos chave="0x4AAAA" aoMudar={aoMudar} />);
    const script = document.head.querySelector('script')!;
    expect(script.src).toBe('https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit');
    const remover = vi.fn();
    window.turnstile = { render: render_, remove: remover };
    script.onload?.(new Event('load'));
    await vi.waitFor(() => expect(aoMudar).toHaveBeenCalledWith('token-de-verdade'));
    expect(render_.mock.calls[0][1]).toMatchObject({ sitekey: '0x4AAAA', language: 'pt-br' });
    unmount();
    expect(remover).toHaveBeenCalledWith('widget-1');
  });
});
````

````diff
diff --git a/src/componentes/layout/Cabecalho.test.tsx b/src/componentes/layout/Cabecalho.test.tsx
index 008a467..99c1513 100644
--- a/src/componentes/layout/Cabecalho.test.tsx
+++ b/src/componentes/layout/Cabecalho.test.tsx
@@ -31,6 +31,16 @@ describe('Cabecalho', () => {
     expect(within(nav).getByRole('link', { name: '01 Profissional' })).not.toHaveAttribute('aria-current');
   });
 
+  it('só tem "Entrar" com a área do cliente ligada (a chave do Turnstile no build): na barra e no menu do celular, que vira "Menu"', () => {
+    const { unmount } = render(<Cabecalho linhas={linhasVisiveis(conteudoExemplo())} nomeDaLoja="Loja Teste" />);
+    expect(screen.queryByRole('link', { name: 'Entrar' })).toBeNull();
+    expect(screen.getByText('Linhas', { selector: 'summary' })).toBeInTheDocument();
+    unmount();
+    render(<Cabecalho linhas={linhasVisiveis(conteudoExemplo())} nomeDaLoja="Loja Teste" areaDoCliente />);
+    expect(screen.getAllByRole('link', { name: 'Entrar' }).map((l) => l.getAttribute('href'))).toEqual(['/entrar?voltar=%2Flinha%2Fpet', '/entrar?voltar=%2Flinha%2Fpet']);
+    expect(screen.getByText('Menu', { selector: 'summary' })).toBeInTheDocument();
+  });
+
   it('tem o botão do pedido, vazio enquanto não há itens', () => {
     render(<Cabecalho linhas={linhasVisiveis(conteudoExemplo())} nomeDaLoja="Loja Teste" />);
     expect(screen.getByRole('link', { name: 'Pedido, vazio' })).toHaveAttribute('href', '/pedido');
````

````diff
diff --git a/src/lib/site/cabecalhos.test.ts b/src/lib/site/cabecalhos.test.ts
index d313a9c..698adc0 100644
--- a/src/lib/site/cabecalhos.test.ts
+++ b/src/lib/site/cabecalhos.test.ts
@@ -29,6 +29,10 @@ describe('public/_headers (spec §13)', () => {
     }
   });
 
+  it('as páginas da área do cliente (entrar, cadastro e Minha conta) ficam fora dos buscadores', () => {
+    for (const caminho of ['/entrar', '/cadastro', '/conta']) expect(r.get(caminho), caminho).toEqual({ 'X-Robots-Tag': 'noindex' });
+  });
+
   it('versao.json nunca vai para o cache; o catálogo e os PDFs, que mudam a cada publicação com o mesmo nome, sempre conferem a versão', () => {
     expect(r.get('/versao.json')).toEqual({ 'Cache-Control': 'no-store' });
     // Com max-age, uma página recarregada logo depois de um deploy reconciliava o pedido com o catálogo velho e tirava dele o produto novo.
@@ -43,7 +47,7 @@ describe('public/_headers (spec §13)', () => {
   });
 
   it('só estas regras: as outras páginas e arquivos ficam com o padrão da Cloudflare (revalidar sempre)', () => {
-    expect([...r.keys()]).toEqual(['/*', '/admin', '/admin/*', '/versao.json', '/catalogo.json', '/pdf/*', '/_next/static/*', '/img/*']);
+    expect([...r.keys()]).toEqual(['/*', '/admin', '/admin/*', '/entrar', '/cadastro', '/conta', '/versao.json', '/catalogo.json', '/pdf/*', '/_next/static/*', '/img/*']);
   });
 });
 
````

- [ ] **Passo 2: rode e veja falhar**

```bash
npx vitest run src/componentes/clientes/EntradaDoCliente.test.tsx src/componentes/clientes/VerificacaoContraRobos.test.tsx src/componentes/layout/Cabecalho.test.tsx src/lib/clientes/api-do-site.test.ts src/lib/clientes/area.test.ts src/lib/clientes/sinal.test.ts src/lib/site/cabecalhos.test.ts
```

Esperado: `Test Files  7 failed (7)` e `Tests  3 failed | 9 passed (12)`: os 5 arquivos novos não carregam, e falham o "Entrar" do cabeçalho e o `noindex` do `_headers`.

- [ ] **Passo 3: o sinal, a API do site, a verificação, o cabeçalho e o build de teste**

`src/lib/clientes/sinal.ts`:

````ts
/** A chave do sinal de "entrou" no localStorage (spec da fase 8, §7.4). */
export const CHAVE_DO_SINAL = 'pc-cliente-v1';

/** O que o navegador guarda de quem entrou: só o nome de exibição. O resto da conta vem da API, e os preços nunca ficam aqui. */
export type Sinal = { nome: string };

type Ouvinte = () => void;

export type ArmazemDoSinal = {
  assinar: (ouvinte: Ouvinte) => () => void;
  /** O sinal atual (o mesmo objeto enquanto nada muda), ou `null` para quem não entrou. */
  obter: () => Sinal | null;
  /** No HTML estático e na hidratação, ninguém entrou. */
  obterServidor: () => Sinal | null;
  gravar: (nome: string) => void;
  /** Sair, ou um 401 da API: o sinal some, e a página volta a ser a de quem não entrou. */
  apagar: () => void;
};

function lerSinal(texto: string | null): Sinal | null {
  if (!texto) return null;
  try {
    const valor = JSON.parse(texto) as Partial<Sinal> | null;
    return typeof valor?.nome === 'string' && valor.nome.trim() ? { nome: valor.nome.trim().slice(0, 120) } : null;
  } catch {
    return null;
  }
}

/**
 * Sem o sinal, a página não chama a API: o visitante anônimo não paga nada pela área do cliente (spec §7.4). O sinal pode estar
 * velho (a sessão acabou em outro aparelho): a primeira chamada que der 401 o apaga.
 */
export function criarArmazemDoSinal(obterArmazenamento: () => Storage | null): ArmazemDoSinal {
  const ouvintes = new Set<Ouvinte>();
  let atual: Sinal | null = null;
  let textoLido: string | null | undefined;

  const armazenamento = () => {
    try {
      return obterArmazenamento();
    } catch {
      return null;
    }
  };

  function sincronizar(): Sinal | null {
    let texto: string | null = null;
    try {
      texto = armazenamento()?.getItem(CHAVE_DO_SINAL) ?? null;
    } catch {
      texto = null;
    }
    if (texto !== textoLido) {
      textoLido = texto;
      atual = lerSinal(texto);
    }
    return atual;
  }

  const avisar = () => ouvintes.forEach((ouvinte) => ouvinte());

  function aoMudarEmOutraAba(evento: StorageEvent) {
    if (evento.key !== null && evento.key !== CHAVE_DO_SINAL) return;
    const antes = atual;
    if (sincronizar() !== antes) avisar();
  }

  function escrever(texto: string | null) {
    try {
      const local = armazenamento();
      if (texto === null) local?.removeItem(CHAVE_DO_SINAL);
      else local?.setItem(CHAVE_DO_SINAL, texto);
    } catch {
      // Sem localStorage (modo privado, cota cheia), o sinal vive só nesta página.
    }
    textoLido = texto;
    atual = lerSinal(texto);
    avisar();
  }

  return {
    assinar(ouvinte) {
      ouvintes.add(ouvinte);
      if (ouvintes.size === 1) window.addEventListener('storage', aoMudarEmOutraAba);
      return () => {
        ouvintes.delete(ouvinte);
        if (ouvintes.size === 0) window.removeEventListener('storage', aoMudarEmOutraAba);
      };
    },
    obter: () => (textoLido === undefined ? sincronizar() : atual),
    obterServidor: () => null,
    gravar: (nome) => escrever(JSON.stringify({ nome })),
    apagar: () => escrever(null),
  };
}

export const armazemDoSinal = criarArmazemDoSinal(() => (typeof window === 'undefined' ? null : window.localStorage));
````

`src/lib/clientes/api-do-site.ts`:

````ts
import type { ContaDoCliente, PedidoDeCadastro, PedidoDeCodigo, RespostaEntrar } from '../api/tipos';
import type { DadosDoCliente } from './dados';
import { ErroDaApi, lerJsonDaApi, pedirNaApi, type Buscar } from '../painel/api';
import { armazemDoSinal, type ArmazemDoSinal } from './sinal';

export { ErroDaApi };

/** A API do cliente no site (spec da fase 8, §7.2 a §7.8), com os mesmos erros da do painel. */
export type ApiDoSite = {
  pedirCodigo(pedido: PedidoDeCodigo): Promise<void>;
  entrar(email: string, codigo: string): Promise<RespostaEntrar>;
  sair(): Promise<void>;
  pedirCadastro(pedido: PedidoDeCadastro): Promise<void>;
  conta(): Promise<ContaDoCliente>;
  salvarDados(dados: DadosDoCliente, alteradoEm: string): Promise<ContaDoCliente>;
  excluirConta(): Promise<void>;
};

/**
 * Entrar grava o sinal no navegador; sair, excluir e qualquer 401 o apagam (a sessão acabou em outro lugar, ou a loja bloqueou).
 */
export function criarApiDoSite(buscar: Buscar = (entrada, init) => fetch(entrada, init), sinal: ArmazemDoSinal = armazemDoSinal): ApiDoSite {
  async function pedir(metodo: 'GET' | 'POST', rota: string, corpo?: unknown): Promise<Response> {
    try {
      return await pedirNaApi(buscar, metodo, `/api/cliente/${rota}`, corpo);
    } catch (e) {
      if (e instanceof ErroDaApi && e.status === 401) sinal.apagar();
      throw e;
    }
  }
  return {
    async pedirCodigo(pedido) {
      await pedir('POST', 'codigo', pedido);
    },
    async entrar(email, codigo) {
      const resposta = await lerJsonDaApi<RespostaEntrar>(await pedir('POST', 'entrar', { email, codigo }));
      sinal.gravar(resposta.nome);
      return resposta;
    },
    async sair() {
      await pedir('POST', 'sair', {});
      sinal.apagar();
    },
    async pedirCadastro(pedido) {
      await pedir('POST', 'cadastro', pedido);
    },
    conta: async () => lerJsonDaApi<ContaDoCliente>(await pedir('GET', 'conta')),
    async salvarDados(dados, alteradoEm) {
      const conta = await lerJsonDaApi<ContaDoCliente>(await pedir('POST', 'dados', { dados, alteradoEm }));
      sinal.gravar(conta.nome);
      return conta;
    },
    async excluirConta() {
      await pedir('POST', 'excluir', {});
      sinal.apagar();
    },
  };
}
````

`src/lib/clientes/area.ts`:

````ts
/**
 * A chave pública do Turnstile, lida no build (spec da fase 8, §7.12). É ela que liga a área do cliente no site: sem ela, o
 * cabeçalho não tem "Entrar", e as páginas da área dizem que ela ainda não está disponível. O João a cadastra por último, depois do
 * banco, dos segredos e do Resend (`docs/operacao.md`, seção 11).
 */
export function chaveDoTurnstile(env: Record<string, string | undefined> = { NEXT_PUBLIC_TURNSTILE_SITE_KEY: process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY }): string | null {
  return env.NEXT_PUBLIC_TURNSTILE_SITE_KEY?.trim() || null;
}

export const areaDoClienteLigada = (): boolean => chaveDoTurnstile() !== null;

/**
 * Para onde voltar depois de entrar (`?voltar=`): só um caminho do próprio site, fora do painel e das telas de entrar e de
 * cadastro. Qualquer outra coisa leva a "Minha conta".
 */
export function caminhoDeVolta(voltar: string | null | undefined): string {
  if (typeof voltar !== 'string' || !voltar.startsWith('/') || voltar.startsWith('//')) return '/conta';
  if (/[\\\u0000-\u001f]/.test(voltar) || /^\/(?:admin|entrar|cadastro)(?:[/?#]|$)/.test(voltar)) return '/conta';
  return voltar;
}
````

`src/lib/clientes/teste-site.ts`:

````ts
import { tratarApi } from '../api/roteador';
import { criarAmbienteDoCliente } from '../api/teste-cliente';
import { ORIGEM_DE_TESTE } from '../api/teste-api';
import { criarApiDoSite } from './api-do-site';
import { criarArmazemDoSinal } from './sinal';

/**
 * Só para os testes das páginas do cliente: a API de verdade sobre o banco e o Resend de mentira, um "navegador" que guarda o
 * cookie `pc_cliente` e o sinal num localStorage próprio, e os atalhos de `criarAmbienteDoCliente`.
 */
export async function criarSiteDeTeste(extras: Parameters<typeof criarAmbienteDoCliente>[0] = {}) {
  const amb = await criarAmbienteDoCliente(extras);
  let cookie = '';
  const buscar = async (entrada: string, init?: RequestInit) => {
    const cabecalhos = new Headers(init?.headers);
    cabecalhos.set('origin', ORIGEM_DE_TESTE);
    if (cookie) cabecalhos.set('cookie', cookie);
    const resposta = await tratarApi(new Request(new URL(entrada, ORIGEM_DE_TESTE), { method: init?.method, headers: cabecalhos, body: init?.body }), amb.deps);
    const definido = resposta.headers.get('set-cookie');
    if (definido) cookie = definido.startsWith('pc_cliente=;') ? '' : definido.split(';')[0];
    return resposta;
  };
  const guardado = new Map<string, string>();
  const armazenamento = {
    getItem: (chave: string) => guardado.get(chave) ?? null,
    setItem: (chave: string, valor: string) => void guardado.set(chave, valor),
    removeItem: (chave: string) => void guardado.delete(chave),
  } as Storage;
  const sinal = criarArmazemDoSinal(() => armazenamento);
  return { ...amb, buscar, sinal, api: criarApiDoSite(buscar, sinal), cookieDoNavegador: () => cookie };
}
````

`src/componentes/clientes/VerificacaoContraRobos.tsx`:

````tsx
'use client';

import { useEffect, useRef } from 'react';
import { CHAVE_DO_TURNSTILE_DE_TESTE, TOKEN_DO_TURNSTILE_DE_TESTE } from '@/lib/clientes/turnstile';

type Turnstile = {
  render: (alvo: HTMLElement, opcoes: Record<string, unknown>) => string;
  remove: (id: string) => void;
};

declare global {
  interface Window {
    turnstile?: Turnstile;
  }
}

const SCRIPT = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
let carregando: Promise<Turnstile> | null = null;

/** O script do Turnstile, carregado uma vez e só nas páginas que mandam e-mail (spec da fase 8, §7.1). */
function carregarTurnstile(): Promise<Turnstile> {
  if (window.turnstile) return Promise.resolve(window.turnstile);
  carregando ??= new Promise((resolver, rejeitar) => {
    const script = document.createElement('script');
    script.src = SCRIPT;
    script.async = true;
    script.onload = () => (window.turnstile ? resolver(window.turnstile) : rejeitar(new Error('Turnstile não carregou')));
    script.onerror = () => {
      carregando = null;
      rejeitar(new Error('Turnstile não carregou'));
    };
    document.head.append(script);
  });
  return carregando;
}

type Props = {
  chave: string;
  /** O token, quando a verificação passa; `null` quando vence ou dá erro (o botão de enviar espera um token novo). */
  aoMudar: (token: string | null) => void;
};

/**
 * A verificação contra robôs (Turnstile). Cada token vale uma vez: depois de um envio, a página monta o componente de novo
 * (com outra `key`) para ganhar outro. Com a chave de teste, nada é carregado e o token de teste chega na hora.
 */
export function VerificacaoContraRobos({ chave, aoMudar }: Props) {
  const alvo = useRef<HTMLDivElement>(null);
  const aoMudarAtual = useRef(aoMudar);
  aoMudarAtual.current = aoMudar;

  useEffect(() => {
    if (chave === CHAVE_DO_TURNSTILE_DE_TESTE) {
      aoMudarAtual.current(TOKEN_DO_TURNSTILE_DE_TESTE);
      return;
    }
    let id: string | null = null;
    let ativo = true;
    carregarTurnstile().then(
      (turnstile) => {
        if (!ativo || !alvo.current) return;
        id = turnstile.render(alvo.current, {
          sitekey: chave,
          language: 'pt-br',
          callback: (token: string) => aoMudarAtual.current(token),
          'expired-callback': () => aoMudarAtual.current(null),
          'error-callback': () => aoMudarAtual.current(null),
        });
      },
      () => aoMudarAtual.current(null),
    );
    return () => {
      ativo = false;
      if (id) window.turnstile?.remove(id);
    };
  }, [chave]);

  if (chave === CHAVE_DO_TURNSTILE_DE_TESTE) return null;
  return <div ref={alvo} className="min-h-[65px]" />;
}
````

`src/componentes/clientes/EntradaDoCliente.tsx`:

````tsx
'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useRef, useSyncExternalStore } from 'react';
import { criarApiDoSite, type ApiDoSite } from '@/lib/clientes/api-do-site';
import { armazemDoSinal } from '@/lib/clientes/sinal';

function Pessoa() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" className="size-5 shrink-0" fill="none" stroke="currentColor" strokeWidth="2">
      <circle cx="12" cy="8" r="4" />
      <path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6" />
    </svg>
  );
}

const BOTAO = 'flex min-h-11 min-w-11 items-center justify-center gap-2 border border-papel/40 px-3 text-papel hover:bg-white/10';
const ITEM = 'flex min-h-11 w-full items-center gap-2 px-4 text-left text-sm font-bold uppercase [font-stretch:75%] hover:bg-white/10';

/**
 * O acesso do cliente no cabeçalho (spec da fase 8, §7.7). Quem não entrou vê "Entrar" (é o que o HTML estático traz, e o que
 * fica com o JavaScript desligado). Quem entrou vê o nome da empresa, com "Minha conta" e "Sair". Só aparece com a área do
 * cliente ligada (a chave do Turnstile no build), e nunca chama a API para saber quem é: o nome vem do sinal do navegador.
 * `variante="menu"`: as mesmas opções como itens do menu do celular.
 */
export function EntradaDoCliente({ api, variante = 'barra' }: { api?: ApiDoSite; variante?: 'barra' | 'menu' }) {
  const sinal = useSyncExternalStore(armazemDoSinal.assinar, armazemDoSinal.obter, armazemDoSinal.obterServidor);
  const caminho = usePathname();
  const router = useRouter();
  const menu = useRef<HTMLDetailsElement>(null);

  useEffect(() => {
    if (menu.current) menu.current.open = false;
  }, [caminho]);

  if (!sinal) {
    const voltar = caminho && caminho !== '/' && !/^\/(?:entrar|cadastro|conta)(?:\/|$)/.test(caminho) ? `?voltar=${encodeURIComponent(caminho)}` : '';
    if (variante === 'menu') {
      return (
        <Link href={`/entrar${voltar}`} className={ITEM}>
          <Pessoa />
          Entrar
        </Link>
      );
    }
    return (
      <Link href={`/entrar${voltar}`} aria-label="Entrar" className={BOTAO}>
        <Pessoa />
        <span aria-hidden="true" className="hidden font-mono text-xs uppercase sm:inline">
          Entrar
        </span>
      </Link>
    );
  }

  async function sair() {
    try {
      await (api ?? criarApiDoSite()).sair();
    } catch {
      // Sem rede, o sinal some do mesmo jeito: o cookie da sessão vence sozinho, e a próxima chamada à API diz que é preciso entrar.
      armazemDoSinal.apagar();
    }
    router.push('/');
  }

  const opcoes = (
    <>
      <p className="truncate px-4 pb-2 font-mono text-[11px] uppercase text-papel/75">{sinal.nome}</p>
      <Link href="/conta" className={ITEM}>
        Minha conta
      </Link>
      <button type="button" onClick={() => void sair()} className={ITEM}>
        Sair
      </button>
    </>
  );
  if (variante === 'menu') return opcoes;

  return (
    <details
      ref={menu}
      className="relative"
      onKeyDown={(e) => {
        if (e.key === 'Escape' && menu.current) menu.current.open = false;
      }}
    >
      <summary aria-label={`Conta de ${sinal.nome}`} className={`${BOTAO} cursor-pointer list-none`}>
        <Pessoa />
        <span aria-hidden="true" className="hidden max-w-[9rem] truncate font-mono text-xs uppercase sm:inline">
          {sinal.nome}
        </span>
      </summary>
      <div className="absolute right-0 z-50 mt-2 w-56 bg-marinho py-2 text-papel shadow-xl">{opcoes}</div>
    </details>
  );
}
````

````diff
diff --git a/src/componentes/layout/MenuCelular.tsx b/src/componentes/layout/MenuCelular.tsx
index 54e0ac4..e1c9440 100644
--- a/src/componentes/layout/MenuCelular.tsx
+++ b/src/componentes/layout/MenuCelular.tsx
@@ -4,7 +4,7 @@ import { usePathname } from 'next/navigation';
 import { useEffect, useRef, type ReactNode } from 'react';
 
 /** Menu das linhas no celular: fecha ao navegar (o layout persiste entre páginas) e com Esc. */
-export function MenuCelular({ children }: { children: ReactNode }) {
+export function MenuCelular({ children, rotulo = 'Linhas' }: { children: ReactNode; rotulo?: string }) {
   const ref = useRef<HTMLDetailsElement>(null);
   const caminho = usePathname();
 
@@ -21,7 +21,7 @@ export function MenuCelular({ children }: { children: ReactNode }) {
       }}
     >
       <summary className="flex min-h-11 cursor-pointer list-none items-center border border-papel/40 px-4 font-mono text-xs uppercase">
-        Linhas
+        {rotulo}
       </summary>
       {children}
     </details>
````

````diff
diff --git a/src/componentes/layout/Cabecalho.tsx b/src/componentes/layout/Cabecalho.tsx
index 461a13e..c4aa9d7 100644
--- a/src/componentes/layout/Cabecalho.tsx
+++ b/src/componentes/layout/Cabecalho.tsx
@@ -1,4 +1,5 @@
 import Link from 'next/link';
+import { EntradaDoCliente } from '@/componentes/clientes/EntradaDoCliente';
 import { Logo } from '@/componentes/marca/Logo';
 import { BotaoPedido } from '@/componentes/pedido/BotaoPedido';
 import { nomeCurto, type LinhaVisivel } from '@/lib/conteudo/consultas';
@@ -30,7 +31,12 @@ function ItensLinhas({ linhas, vertical = false }: { linhas: LinhaVisivel[]; ver
   );
 }
 
-export function Cabecalho({ linhas, nomeDaLoja }: { linhas: LinhaVisivel[]; nomeDaLoja: string }) {
+/**
+ * `areaDoCliente`: com a área do cliente ligada (a chave do Turnstile no build), o cabeçalho tem "Entrar" (spec da fase 8, §7.7). No
+ * computador, ele fica na barra. No celular, vai para dentro do menu, que passa a se chamar "Menu": em 320 px, um quarto botão de
+ * 44 px espremia o logo para 13 px (medido).
+ */
+export function Cabecalho({ linhas, nomeDaLoja, areaDoCliente = false }: { linhas: LinhaVisivel[]; nomeDaLoja: string; areaDoCliente?: boolean }) {
   return (
     <header className="sticky top-0 z-40 bg-marinho text-papel">
       <div className="mx-auto flex max-w-7xl items-center gap-2 px-4 py-2 min-[360px]:gap-4 sm:px-6 md:gap-8">
@@ -46,11 +52,23 @@ export function Cabecalho({ linhas, nomeDaLoja }: { linhas: LinhaVisivel[]; nome
         </nav>
         <div className="ml-auto flex items-center gap-2">
           <Busca />
+          {areaDoCliente && (
+            <div className="hidden md:flex">
+              <EntradaDoCliente />
+            </div>
+          )}
           <BotaoPedido />
-          <MenuCelular>
-            <nav aria-label="Linhas de produtos (menu)" className="absolute right-0 z-50 mt-2 w-60 bg-marinho py-2 shadow-xl">
-              <ItensLinhas linhas={linhas} vertical />
-            </nav>
+          <MenuCelular rotulo={areaDoCliente ? 'Menu' : 'Linhas'}>
+            <div className="absolute right-0 z-50 mt-2 w-60 bg-marinho py-2 shadow-xl">
+              <nav aria-label="Linhas de produtos (menu)">
+                <ItensLinhas linhas={linhas} vertical />
+              </nav>
+              {areaDoCliente && (
+                <div className="mt-2 border-t border-papel/20 pt-2">
+                  <EntradaDoCliente variante="menu" />
+                </div>
+              )}
+            </div>
           </MenuCelular>
         </div>
       </div>
````

````diff
diff --git a/src/componentes/layout/MoldeDoSite.tsx b/src/componentes/layout/MoldeDoSite.tsx
index fe31321..fd6bb02 100644
--- a/src/componentes/layout/MoldeDoSite.tsx
+++ b/src/componentes/layout/MoldeDoSite.tsx
@@ -1,6 +1,7 @@
 import type { ReactNode } from 'react';
 import { obterConteudo } from '@/lib/conteudo/carregar';
 import { linhasVisiveis } from '@/lib/conteudo/consultas';
+import { areaDoClienteLigada } from '@/lib/clientes/area';
 import { lerPdfsPublicados } from '@/lib/pdf/publicados';
 import { AvisoPedido } from '@/componentes/pedido/AvisoPedido';
 import { Cabecalho } from './Cabecalho';
@@ -17,7 +18,7 @@ export function MoldeDoSite({ children }: { children: ReactNode }) {
       >
         Pular para o conteúdo
       </a>
-      <Cabecalho linhas={linhasVisiveis(conteudo)} nomeDaLoja={conteudo.config.loja.nome} />
+      <Cabecalho linhas={linhasVisiveis(conteudo)} nomeDaLoja={conteudo.config.loja.nome} areaDoCliente={areaDoClienteLigada()} />
       <AvisoPedido />
       <main id="conteudo">{children}</main>
       <Rodape config={conteudo.config} pdfs={lerPdfsPublicados()} />
````

````diff
diff --git a/public/_headers b/public/_headers
index fce78c8..ef0beb5 100644
--- a/public/_headers
+++ b/public/_headers
@@ -12,6 +12,16 @@
   X-Frame-Options: DENY
   X-Robots-Tag: noindex
 
+# As páginas da área do cliente (fase 8b2) são pessoais: fora dos buscadores.
+/entrar
+  X-Robots-Tag: noindex
+
+/cadastro
+  X-Robots-Tag: noindex
+
+/conta
+  X-Robots-Tag: noindex
+
 /versao.json
   Cache-Control: no-store
 
````

````diff
diff --git a/scripts/build-de-teste.ts b/scripts/build-de-teste.ts
index f55de0a..cb4718c 100644
--- a/scripts/build-de-teste.ts
+++ b/scripts/build-de-teste.ts
@@ -1,9 +1,11 @@
 import { spawnSync } from 'node:child_process';
+import { CHAVE_DO_TURNSTILE_DE_TESTE } from '../src/lib/clientes/turnstile';
 import { PASTA_DA_COPIA_FIXA } from './teste/build-de-teste';
 
 /**
  * `npm run build:teste`: o build de sempre, mas com a cópia fixa do conteúdo inicial no lugar do `content/`. É sobre ele que
- * os testes ponta a ponta rodam: o `content/` de verdade muda pelo painel e não serve de gabarito.
+ * os testes ponta a ponta rodam: o `content/` de verdade muda pelo painel e não serve de gabarito. A área do cliente vem ligada,
+ * com a chave de teste do Turnstile, que não carrega nada da Cloudflare.
  */
-const resultado = spawnSync('npm run build', { stdio: 'inherit', shell: true, env: { ...process.env, PASTA_DO_CONTEUDO: PASTA_DA_COPIA_FIXA } });
+const resultado = spawnSync('npm run build', { stdio: 'inherit', shell: true, env: { ...process.env, PASTA_DO_CONTEUDO: PASTA_DA_COPIA_FIXA, NEXT_PUBLIC_TURNSTILE_SITE_KEY: CHAVE_DO_TURNSTILE_DE_TESTE } });
 process.exit(resultado.status ?? 1);
````

- [ ] **Passo 4: rode e veja passar**

```bash
npx vitest run src/componentes/clientes/EntradaDoCliente.test.tsx src/componentes/clientes/VerificacaoContraRobos.test.tsx src/componentes/layout/Cabecalho.test.tsx src/lib/clientes/api-do-site.test.ts src/lib/clientes/area.test.ts src/lib/clientes/sinal.test.ts src/lib/site/cabecalhos.test.ts src/lib/precos/isolamento.test.ts
npx tsc --noEmit
```

Esperado: `Test Files  8 passed (8)` e `Tests  30 passed (30)` (as 7 da tarefa com 28 testes, mais a guarda dos preços); `tsc` sem saída.

- [ ] **Passo 5: commit**

```bash
git add src public scripts/build-de-teste.ts
git commit -m "feat: o site sabe quem entrou (só um sinal com o nome no navegador), o \"Entrar\" no cabeçalho e a verificação contra robôs, ligados pela chave pública do Turnstile"
```

---

### Task 7: as páginas Entrar e Pedir cadastro

**Sem a chave no build:** as duas páginas mostram `AreaIndisponivel`: "A área do cliente ainda não está disponível", com os links para o catálogo e o WhatsApp.

**`TelaDeEntrar`:**
- o e-mail e a verificação pedem o código, e a frase que segue é a mesma para qualquer e-mail;
- o código vai numa caixa só, com as 6 casas desenhadas, `one-time-code`, e aceita colar "482 913";
- depois, a página vai para o `?voltar=` ou para `/conta`;
- tem "Pedir outro código";
- quem já entrou vê um aviso com o link para Minha conta.

**`TelaDeCadastro`:**
- os 12 campos, com o preenchimento automático do navegador e o aceite da Política, que tem link;
- o código confirma o e-mail;
- o fim é "Pedido enviado", ou "Este e-mail já está com a loja", com o link para Entrar;
- se o e-mail não sai, o formulário fica com os dados.

**`CamposDoCliente`:** serve ao cadastro e a Minha conta. Os campos que só a loja muda aparecem só para leitura, com a dica.

As páginas têm `noindex`.

**Arquivos:**
- Criar:
  - `src/componentes/clientes/classes.ts`, `CampoDoCodigo.tsx`, `CamposDoCliente.tsx` e `AreaIndisponivel.tsx`;
  - `src/componentes/clientes/TelaDeEntrar.tsx` e `TelaDeCadastro.tsx`;
  - `src/app/(site)/entrar/page.tsx` e `src/app/(site)/cadastro/page.tsx`.
- Testes: `src/componentes/clientes/TelaDeEntrar.test.tsx` e `src/componentes/clientes/TelaDeCadastro.test.tsx`

**Interfaces:**
- Consome: a Task 6; `CAMPOS_DO_CLIENTE`, `validarDadosDoCliente`, `normalizarDadosDoCliente`, `clienteVazio` e `lerEmail` (8b1 e Task 3).
- Produz:
  - `CampoDoCodigo({ valor, aoMudar, erro?, id? })`;
  - `CamposDoCliente({ prefixo, dados, erros, aoMudar, somenteLeitura? })`;
  - `AreaIndisponivel({ whatsapp })`;
  - `TelaDeEntrar({ chave, whatsapp, api? })` e `TelaDeCadastro({ chave, whatsapp, api? })`;
  - as classes do site: `ROTULO`, `CAMPO`, `BOTAO`, `BOTAO_SECUNDARIO`, `LINK`, `AVISO` e `ERRO`.

- [ ] **Passo 1: escreva os testes**

`src/componentes/clientes/TelaDeEntrar.test.tsx`:

````tsx
// @vitest-environment jsdom
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { mudarSituacao } from '@/lib/api/clientes-no-banco';
import { armazemDoSinal } from '@/lib/clientes/sinal';
import { CHAVE_DO_TURNSTILE_DE_TESTE } from '@/lib/clientes/turnstile';
import { criarSiteDeTeste } from '@/lib/clientes/teste-site';
import { TelaDeEntrar } from './TelaDeEntrar';

const substituir = vi.fn();
vi.mock('next/navigation', () => ({ useRouter: () => ({ replace: substituir, push: vi.fn() }), usePathname: () => '/entrar' }));

const EMAIL = 'compras@boavista.com.br';

beforeEach(() => {
  substituir.mockClear();
  act(() => armazemDoSinal.apagar());
  window.history.replaceState(null, '', '/entrar');
});

async function abrir() {
  const site = await criarSiteDeTeste();
  render(<TelaDeEntrar chave={CHAVE_DO_TURNSTILE_DE_TESTE} whatsapp="554935552636" api={site.api} />);
  return site;
}

async function pedirCodigo(email: string) {
  fireEvent.change(screen.getByLabelText('E-mail'), { target: { value: email } });
  fireEvent.click(screen.getByRole('button', { name: 'Enviar código' }));
  await screen.findByRole('heading', { name: 'Digite o código' });
}

describe('TelaDeEntrar', () => {
  it('pede o código, diz a frase que vale para qualquer e-mail e, com o código certo, entra e vai para Minha conta', async () => {
    const site = await abrir();
    await site.cadastrar();
    await pedirCodigo(EMAIL);
    await waitFor(() => expect(screen.getByRole('heading', { name: 'Digite o código' })).toHaveFocus());
    expect(screen.getByRole('status')).toHaveTextContent('Se este e-mail tiver cadastro aprovado, o código chega em até um minuto. Confira também o spam.');
    expect(screen.getByLabelText('Código de 6 números')).toHaveAttribute('autocomplete', 'one-time-code');
    const codigo = (await site.ultimoCodigo(EMAIL))!;
    fireEvent.change(screen.getByLabelText('Código de 6 números'), { target: { value: `${codigo.slice(0, 3)} ${codigo.slice(3)}` } });
    expect(screen.getByLabelText('Código de 6 números')).toHaveValue(codigo);
    fireEvent.click(screen.getByRole('button', { name: 'Entrar' }));
    await waitFor(() => expect(substituir).toHaveBeenCalledWith('/conta'));
    expect(armazemDoSinal.obter()).toBeNull();
    expect(site.sinal.obter()).toEqual({ nome: 'Boa Vista Agro' });
  });

  it('volta para a página de onde a pessoa veio (?voltar=), só se for do próprio site', async () => {
    window.history.replaceState(null, '', '/entrar?voltar=%2Fpedido');
    const site = await abrir();
    await site.cadastrar();
    await pedirCodigo(EMAIL);
    fireEvent.change(screen.getByLabelText('Código de 6 números'), { target: { value: (await site.ultimoCodigo(EMAIL))! } });
    fireEvent.click(screen.getByRole('button', { name: 'Entrar' }));
    await waitFor(() => expect(substituir).toHaveBeenCalledWith('/pedido'));
  });

  it('e-mail desconhecido: a mesma tela do código, e nenhum código chega', async () => {
    const site = await abrir();
    await pedirCodigo('ninguem@nada.com.br');
    expect(screen.getByRole('status')).toHaveTextContent('Se este e-mail tiver cadastro aprovado');
    await site.terminarAdiadas();
    expect(site.resend.enviados()).toEqual([]);
  });

  it('código errado mostra o erro do servidor; "Pedir outro código" volta ao e-mail', async () => {
    const site = await abrir();
    const cliente = await site.cadastrar();
    await pedirCodigo(EMAIL);
    const certo = (await site.ultimoCodigo(EMAIL))!;
    fireEvent.change(screen.getByLabelText('Código de 6 números'), { target: { value: certo === '000000' ? '111111' : '000000' } });
    fireEvent.click(screen.getByRole('button', { name: 'Entrar' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Código incorreto. Confira o e-mail e digite de novo.');
    await mudarSituacao(site.banco, cliente.id, 'ativo', 'bloqueado', null, site.deps.agora());
    fireEvent.click(screen.getByRole('button', { name: 'Pedir outro código' }));
    expect(screen.getByLabelText('E-mail')).toHaveValue(EMAIL);
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('e-mail inválido nem vai para o servidor; há os links para pedir cadastro e falar com a loja', async () => {
    const site = await abrir();
    fireEvent.change(screen.getByLabelText('E-mail'), { target: { value: 'maria@' } });
    fireEvent.click(screen.getByRole('button', { name: 'Enviar código' }));
    expect(screen.getByRole('alert')).toHaveTextContent('E-mail inválido.');
    expect(site.turnstile.verificacoes()).toBe(0);
    expect(screen.getByRole('link', { name: 'Pedir cadastro' })).toHaveAttribute('href', '/cadastro');
    expect(screen.getByRole('link', { name: 'fale com a loja pelo WhatsApp' })).toHaveAttribute('href', 'https://wa.me/554935552636');
  });

  it('quem já entrou vê um aviso com o link para Minha conta', async () => {
    act(() => armazemDoSinal.gravar('Boa Vista Agro'));
    await abrir();
    expect(screen.getByText(/Você já entrou como Boa Vista Agro\./)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Ir para Minha conta' })).toHaveAttribute('href', '/conta');
  });
});
````

`src/componentes/clientes/TelaDeCadastro.test.tsx`:

````tsx
// @vitest-environment jsdom
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import type { DadosDoCliente } from '@/lib/clientes/dados';
import { CLIENTE_VALIDO, outroCliente } from '@/lib/clientes/teste-clientes';
import { CHAVE_DO_TURNSTILE_DE_TESTE } from '@/lib/clientes/turnstile';
import { criarSiteDeTeste } from '@/lib/clientes/teste-site';
import { TelaDeCadastro } from './TelaDeCadastro';

vi.mock('next/navigation', () => ({ useRouter: () => ({ replace: vi.fn(), push: vi.fn() }), usePathname: () => '/cadastro' }));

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

async function abrir() {
  const site = await criarSiteDeTeste();
  render(<TelaDeCadastro chave={CHAVE_DO_TURNSTILE_DE_TESTE} whatsapp="554935552636" api={site.api} />);
  return site;
}

async function enviarEConfirmar(site: Awaited<ReturnType<typeof abrir>>, dados: DadosDoCliente) {
  preencher(dados);
  fireEvent.click(screen.getByRole('checkbox'));
  fireEvent.click(screen.getByRole('button', { name: 'Enviar pedido de cadastro' }));
  await screen.findByRole('heading', { name: 'Confirme o e-mail' });
  fireEvent.change(screen.getByLabelText('Código de 6 números'), { target: { value: (await site.ultimoCodigo(dados.email.trim().toLowerCase()))! } });
  fireEvent.click(screen.getByRole('button', { name: 'Confirmar pedido' }));
}

describe('TelaDeCadastro', () => {
  it('os campos do cadastro usam o preenchimento automático do navegador, e a Política tem link', async () => {
    await abrir();
    expect(screen.getByLabelText('Razão social')).toHaveAttribute('autocomplete', 'organization');
    expect(screen.getByLabelText('E-mail')).toHaveAttribute('autocomplete', 'email');
    expect(screen.getByLabelText('CEP')).toHaveAttribute('autocomplete', 'postal-code');
    expect(screen.getByRole('link', { name: 'Política de Privacidade' })).toHaveAttribute('href', '/privacidade');
  });

  it('sem preencher, aponta os campos obrigatórios e o aceite, e não pede código nenhum', async () => {
    const site = await abrir();
    fireEvent.click(screen.getByRole('button', { name: 'Enviar pedido de cadastro' }));
    expect(screen.getByLabelText('Razão social')).toHaveFocus();
    expect(screen.getByLabelText('Razão social')).toHaveAccessibleDescription('Informe a razão social.');
    preencher(CLIENTE_VALIDO);
    fireEvent.click(screen.getByRole('button', { name: 'Enviar pedido de cadastro' }));
    expect(screen.getByRole('checkbox')).toHaveFocus();
    expect(screen.getByText('Marque que leu a Política de Privacidade para enviar.')).toBeInTheDocument();
    expect(site.resend.enviados()).toEqual([]);
  });

  it('com tudo certo, manda o código ao e-mail; com o código, o pedido vai para a loja', async () => {
    const site = await abrir();
    await enviarEConfirmar(site, CLIENTE_VALIDO);
    await waitFor(() => expect(screen.getByRole('heading', { name: 'Pedido enviado' })).toHaveFocus());
    expect(screen.getByRole('status')).toHaveTextContent('Recebemos seu pedido de cadastro. A loja vai analisar e você recebe um e-mail quando ele for aprovado.');
    expect(site.banco.ler<{ situacao: string; email: string }>('SELECT situacao, email FROM clientes')).toEqual([{ situacao: 'pendente', email: 'compras@boavista.com.br' }]);
  });

  it('e-mail que já tem cadastro: depois do código, a tela diz e leva para Entrar', async () => {
    const site = await abrir();
    await site.cadastrar('ativo', outroCliente());
    await enviarEConfirmar(site, outroCliente());
    expect(await screen.findByRole('heading', { name: 'Este e-mail já está com a loja' })).toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent('Este e-mail já tem cadastro. Entre com ele.');
    expect(screen.getByRole('link', { name: 'Entrar' })).toHaveAttribute('href', '/entrar');
  });

  it('se o e-mail do código não sai, a tela diz e fica no formulário com os dados', async () => {
    const site = await abrir();
    vi.spyOn(console, 'error').mockImplementation(() => {});
    site.resend.recusarAsProximas(1);
    preencher(CLIENTE_VALIDO);
    fireEvent.click(screen.getByRole('checkbox'));
    fireEvent.click(screen.getByRole('button', { name: 'Enviar pedido de cadastro' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Não foi possível enviar o e-mail agora.');
    expect(screen.getByLabelText('Razão social')).toHaveValue('Agropecuária Boa Vista Ltda');
  });
});
````

- [ ] **Passo 2: rode e veja falhar**

```bash
npx vitest run src/componentes/clientes/TelaDeCadastro.test.tsx src/componentes/clientes/TelaDeEntrar.test.tsx
```

Esperado: `Test Files  2 failed (2)` e `Tests  no tests`: as telas ainda não existem.

- [ ] **Passo 3: as peças, as telas e as páginas**

`src/componentes/clientes/classes.ts`:

````ts
/** As classes das telas do cliente no site, as mesmas do formulário do pedido (spec da fase 8, §7.2): rótulo em cima, exemplo em cinza. */
export const ROTULO = 'block font-mono text-[11px] uppercase text-cinza';
export const CAMPO =
  'mt-1 block min-h-11 w-full border-2 border-marinho bg-white px-3 text-base text-tinta placeholder:text-cinza aria-[invalid=true]:border-erro read-only:bg-concreto read-only:text-cinza';
export const BOTAO =
  'inline-flex min-h-12 items-center justify-center border-2 border-marinho bg-amarelo px-5 text-sm font-extrabold uppercase tracking-wide text-marinho [font-stretch:80%] hover:bg-marinho hover:text-amarelo disabled:cursor-not-allowed disabled:opacity-60';
export const BOTAO_SECUNDARIO =
  'inline-flex min-h-12 items-center justify-center border-[1.5px] border-marinho px-4 text-xs font-bold uppercase tracking-wide text-marinho [font-stretch:80%] hover:bg-white disabled:cursor-not-allowed disabled:opacity-60';
export const LINK = 'font-semibold text-marinho underline';
export const AVISO = 'border-l-4 border-marinho bg-amarelo-claro px-4 py-3 text-sm';
export const ERRO = 'border-l-4 border-erro bg-white px-4 py-3 text-sm text-tinta';
````

`src/componentes/clientes/CampoDoCodigo.tsx`:

````tsx
'use client';

import { CAMPO, ROTULO } from './classes';

type Props = { valor: string; aoMudar: (valor: string) => void; erro?: string | null; id?: string };

/**
 * O código de 6 números (spec da fase 8, §7.3). Uma caixa só, com as 6 casas desenhadas pelo espaçamento: colar o código e o
 * preenchimento automático do celular (`one-time-code`) funcionam sem truque, e o leitor de tela lê um campo só.
 */
export function CampoDoCodigo({ valor, aoMudar, erro, id = 'codigo' }: Props) {
  return (
    <div>
      <label htmlFor={id} className={ROTULO}>
        Código de 6 números
      </label>
      <input
        id={id}
        name="codigo"
        value={valor}
        onChange={(e) => aoMudar(e.target.value.replace(/[^\d]/g, '').slice(0, 6))}
        inputMode="numeric"
        autoComplete="one-time-code"
        pattern="[0-9]{6}"
        maxLength={7}
        aria-invalid={erro ? true : undefined}
        aria-describedby={erro ? `${id}-erro` : undefined}
        className={`${CAMPO} max-w-[14rem] text-center font-mono text-2xl tracking-[0.5em]`}
      />
      {erro && (
        <p id={`${id}-erro`} className="mt-1 text-sm text-erro">
          {erro}
        </p>
      )}
    </div>
  );
}
````

`src/componentes/clientes/CamposDoCliente.tsx`:

````tsx
'use client';

import { CAMPOS_DO_CLIENTE, type CampoDoCliente, type DadosDoCliente, type ErrosDoCliente } from '@/lib/clientes/dados';
import { UFS } from '@/lib/pedido/lojista';
import { CAMPO, ROTULO } from './classes';

type Props = {
  /** Os ids ficam `<prefixo>-<campo>`: a tela põe o foco no primeiro campo com erro. */
  prefixo: string;
  dados: DadosDoCliente;
  erros: ErrosDoCliente;
  aoMudar: (campo: CampoDoCliente, valor: string) => void;
  /** Campos que aparecem mas não se editam (em Minha conta, o e-mail e o CNPJ), com a dica de quem muda. */
  somenteLeitura?: Partial<Record<CampoDoCliente, string>>;
};

/** A largura de cada campo na grade de 6 colunas do computador (no celular, um embaixo do outro), como na ficha do painel. */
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

/** Os 12 campos do cadastro no site (spec da fase 8, §7.2), com o preenchimento automático do navegador e os exemplos em cinza. */
export function CamposDoCliente({ prefixo, dados, erros, aoMudar, somenteLeitura = {} }: Props) {
  return (
    <div className="grid gap-4 sm:grid-cols-6">
      {CAMPOS_DO_CLIENTE.map(({ campo, rotulo, obrigatorio, maximo, exemplo, autoComplete, inputMode }) => {
        const id = `${prefixo}-${campo}`;
        const erro = erros[campo];
        const dica = somenteLeitura[campo];
        const descricao = [dica ? `${id}-dica` : null, erro ? `${id}-erro` : null].filter(Boolean).join(' ') || undefined;
        const comum = {
          id,
          name: campo,
          value: dados[campo],
          autoComplete,
          'aria-invalid': erro ? true : undefined,
          'aria-describedby': descricao,
          className: `${CAMPO} ${campo === 'cnpj' ? 'font-mono' : ''}`,
          onChange: (e: { target: { value: string } }) => aoMudar(campo, e.target.value),
        };
        return (
          <div key={campo} className={`min-w-0 ${LARGURA[campo]}`}>
            <label htmlFor={id} className={ROTULO}>
              {rotulo}
              {obrigatorio ? '' : ' (opcional)'}
            </label>
            {campo === 'uf' ? (
              <select {...comum}>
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
                type={campo === 'email' ? 'email' : 'text'}
                inputMode={inputMode}
                maxLength={maximo}
                placeholder={exemplo}
                readOnly={dica !== undefined}
                autoCapitalize={campo === 'cnpj' ? 'characters' : undefined}
                spellCheck={campo === 'email' || campo === 'cnpj' ? false : undefined}
              />
            )}
            {dica && (
              <p id={`${id}-dica`} className="mt-1 text-xs text-cinza">
                {dica}
              </p>
            )}
            {erro && (
              <p id={`${id}-erro`} className="mt-1 text-sm text-erro">
                {erro}
              </p>
            )}
          </div>
        );
      })}
    </div>
  );
}
````

`src/componentes/clientes/AreaIndisponivel.tsx`:

````tsx
import Link from 'next/link';
import { linkWhatsApp } from '@/lib/pedido/whatsapp';
import { LINK } from './classes';

/** O que as páginas da área do cliente mostram enquanto ela não foi ligada (sem a chave do Turnstile no build). */
export function AreaIndisponivel({ whatsapp }: { whatsapp: string }) {
  return (
    <div className="mt-6 max-w-[60ch] space-y-3 text-lg">
      <p>A área do cliente ainda não está disponível.</p>
      <p className="text-base">
        Para fazer um pedido, monte no{' '}
        <Link href="/" className={LINK}>
          catálogo
        </Link>{' '}
        e envie pelo WhatsApp. Dúvidas,{' '}
        <a href={linkWhatsApp(whatsapp)} className={LINK}>
          fale com a loja pelo WhatsApp
        </a>
        .
      </p>
    </div>
  );
}
````

`src/componentes/clientes/TelaDeEntrar.tsx`:

````tsx
'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState, useSyncExternalStore, type FormEvent } from 'react';
import { criarApiDoSite, ErroDaApi, type ApiDoSite } from '@/lib/clientes/api-do-site';
import { caminhoDeVolta } from '@/lib/clientes/area';
import { lerEmail } from '@/lib/clientes/dados';
import { armazemDoSinal } from '@/lib/clientes/sinal';
import { linkWhatsApp } from '@/lib/pedido/whatsapp';
import { CampoDoCodigo } from './CampoDoCodigo';
import { AVISO, BOTAO, BOTAO_SECUNDARIO, CAMPO, ERRO, LINK, ROTULO } from './classes';
import { VerificacaoContraRobos } from './VerificacaoContraRobos';

type Props = { chave: string; whatsapp: string; api?: ApiDoSite };

const SEM_ROBO = 'Espere a verificação contra robôs terminar e tente de novo.';
const mensagemDe = (e: unknown) => (e instanceof ErroDaApi ? e.message : 'Algo deu errado. Tente de novo.');

/**
 * "Entrar" (spec da fase 8, §7.3): o e-mail e a verificação contra robôs pedem o código; depois, o código de 6 números abre a
 * sessão. A resposta ao pedido de código é a mesma para qualquer e-mail, para não revelar quem é cliente.
 */
export function TelaDeEntrar({ chave, whatsapp, api: apiDada }: Props) {
  const router = useRouter();
  const [api] = useState(() => apiDada ?? criarApiDoSite());
  const sinal = useSyncExternalStore(armazemDoSinal.assinar, armazemDoSinal.obter, armazemDoSinal.obterServidor);
  const [etapa, setEtapa] = useState<'email' | 'codigo'>('email');
  const [email, setEmail] = useState('');
  const [codigo, setCodigo] = useState('');
  const [token, setToken] = useState<string | null>(null);
  /** Cada token do Turnstile vale um envio: trocar a chave monta a verificação de novo. */
  const [rodada, setRodada] = useState(0);
  const [erro, setErro] = useState<string | null>(null);
  const [ocupado, setOcupado] = useState(false);
  const titulo = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    if (etapa === 'codigo') titulo.current?.focus();
  }, [etapa]);

  async function pedirCodigo(e: FormEvent) {
    e.preventDefault();
    setErro(null);
    const lido = lerEmail(email);
    if (!lido) return setErro('E-mail inválido. Confira o @ e o domínio, como em nome@empresa.com.br.');
    if (!token) return setErro(SEM_ROBO);
    setOcupado(true);
    try {
      await api.pedirCodigo({ email: lido, finalidade: 'entrar', turnstile: token });
      setCodigo('');
      setEtapa('codigo');
    } catch (falha) {
      setErro(mensagemDe(falha));
    } finally {
      setToken(null);
      setRodada((n) => n + 1);
      setOcupado(false);
    }
  }

  async function entrar(e: FormEvent) {
    e.preventDefault();
    setErro(null);
    if (codigo.length !== 6) return setErro('Digite os 6 números do código.');
    setOcupado(true);
    try {
      await api.entrar(lerEmail(email)!, codigo);
      router.replace(caminhoDeVolta(new URLSearchParams(window.location.search).get('voltar')));
    } catch (falha) {
      setErro(mensagemDe(falha));
      setOcupado(false);
    }
  }

  const contato = (
    <p className="text-sm">
      Ainda não tem cadastro?{' '}
      <Link href="/cadastro" className={LINK}>
        Pedir cadastro
      </Link>
      . Dúvidas,{' '}
      <a href={linkWhatsApp(whatsapp)} className={LINK}>
        fale com a loja pelo WhatsApp
      </a>
      .
    </p>
  );

  return (
    <div className="mt-6 max-w-md space-y-5">
      {sinal && (
        <p className={AVISO}>
          Você já entrou como {sinal.nome}.{' '}
          <Link href="/conta" className={LINK}>
            Ir para Minha conta
          </Link>
        </p>
      )}
      {etapa === 'email' ? (
        <form noValidate onSubmit={pedirCodigo} className="space-y-4">
          <p>Digite o e-mail do cadastro. Mandamos um código de 6 números para você entrar, sem senha.</p>
          <div>
            <label htmlFor="entrar-email" className={ROTULO}>
              E-mail
            </label>
            <input id="entrar-email" type="email" inputMode="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Ex.: compras@boavista.com.br" className={CAMPO} />
          </div>
          <VerificacaoContraRobos key={rodada} chave={chave} aoMudar={setToken} />
          <button type="submit" disabled={ocupado} className={BOTAO}>
            Enviar código
          </button>
        </form>
      ) : (
        <form noValidate onSubmit={entrar} className="space-y-4">
          <h2 ref={titulo} tabIndex={-1} className="texto-secao text-2xl text-marinho">
            Digite o código
          </h2>
          <p role="status" className={AVISO}>
            Se este e-mail tiver cadastro aprovado, o código chega em até um minuto. Confira também o spam.
          </p>
          <CampoDoCodigo valor={codigo} aoMudar={setCodigo} />
          <div className="flex flex-wrap gap-2">
            <button type="submit" disabled={ocupado} className={BOTAO}>
              Entrar
            </button>
            <button
              type="button"
              onClick={() => {
                setErro(null);
                setEtapa('email');
              }}
              className={BOTAO_SECUNDARIO}
            >
              Pedir outro código
            </button>
          </div>
        </form>
      )}
      {erro && (
        <p role="alert" className={ERRO}>
          {erro}
        </p>
      )}
      {contato}
    </div>
  );
}
````

`src/componentes/clientes/TelaDeCadastro.tsx`:

````tsx
'use client';

import Link from 'next/link';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { criarApiDoSite, ErroDaApi, type ApiDoSite } from '@/lib/clientes/api-do-site';
import { CAMPOS_DO_CLIENTE, clienteVazio, normalizarDadosDoCliente, validarDadosDoCliente, type CampoDoCliente, type DadosDoCliente } from '@/lib/clientes/dados';
import { linkWhatsApp } from '@/lib/pedido/whatsapp';
import { CampoDoCodigo } from './CampoDoCodigo';
import { CamposDoCliente } from './CamposDoCliente';
import { AVISO, BOTAO, BOTAO_SECUNDARIO, ERRO, LINK } from './classes';
import { VerificacaoContraRobos } from './VerificacaoContraRobos';

type Props = { chave: string; whatsapp: string; api?: ApiDoSite };
type Etapa = 'formulario' | 'codigo' | 'pronto';
/** O fim que não é erro: um e-mail que já tem cadastro, ou pedido em análise (só aparece depois do código). */
type Desfecho = { tipo: 'ja-cadastrado' | 'em-analise'; mensagem: string } | null;

const mensagemDe = (e: unknown) => (e instanceof ErroDaApi ? e.message : 'Algo deu errado. Tente de novo.');

/**
 * "Pedir cadastro" (spec da fase 8, §7.2): o formulário fica no navegador; o servidor só recebe o e-mail para mandar o código.
 * Com o código certo, o pedido vai para a loja, que aprova no painel.
 */
export function TelaDeCadastro({ chave, whatsapp, api: apiDada }: Props) {
  const [api] = useState(() => apiDada ?? criarApiDoSite());
  const [etapa, setEtapa] = useState<Etapa>('formulario');
  const [dados, setDados] = useState<DadosDoCliente>(clienteVazio);
  const [aceite, setAceite] = useState(false);
  const [tentou, setTentou] = useState(false);
  const [codigo, setCodigo] = useState('');
  const [token, setToken] = useState<string | null>(null);
  const [rodada, setRodada] = useState(0);
  const [erro, setErro] = useState<string | null>(null);
  const [desfecho, setDesfecho] = useState<Desfecho>(null);
  const [ocupado, setOcupado] = useState(false);
  const titulo = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    if (etapa !== 'formulario') titulo.current?.focus();
  }, [etapa, desfecho]);

  const erros = tentou ? validarDadosDoCliente(dados) : {};
  const faltaAceite = tentou && !aceite;

  async function enviar(e: FormEvent) {
    e.preventDefault();
    setTentou(true);
    setErro(null);
    const encontrados = validarDadosDoCliente(dados);
    const primeiro = CAMPOS_DO_CLIENTE.find(({ campo }) => encontrados[campo]);
    if (primeiro) return document.getElementById(`cadastro-${primeiro.campo}`)?.focus();
    if (!aceite) return document.getElementById('cadastro-aceite')?.focus();
    if (!token) return setErro('Espere a verificação contra robôs terminar e tente de novo.');
    setOcupado(true);
    try {
      await api.pedirCodigo({ email: normalizarDadosDoCliente(dados).email, finalidade: 'cadastro', turnstile: token });
      setCodigo('');
      setEtapa('codigo');
    } catch (falha) {
      setErro(mensagemDe(falha));
    } finally {
      setToken(null);
      setRodada((n) => n + 1);
      setOcupado(false);
    }
  }

  async function confirmar(e: FormEvent) {
    e.preventDefault();
    setErro(null);
    if (codigo.length !== 6) return setErro('Digite os 6 números do código.');
    setOcupado(true);
    try {
      await api.pedirCadastro({ dados, codigo, aceite: true });
      setEtapa('pronto');
    } catch (falha) {
      if (falha instanceof ErroDaApi && (falha.codigo === 'ja-cadastrado' || falha.codigo === 'cadastro-em-analise')) {
        setDesfecho({ tipo: falha.codigo === 'ja-cadastrado' ? 'ja-cadastrado' : 'em-analise', mensagem: falha.message });
        setEtapa('pronto');
      } else setErro(mensagemDe(falha));
    } finally {
      setOcupado(false);
    }
  }

  const mudar = (campo: CampoDoCliente, valor: string) => setDados((atual) => ({ ...atual, [campo]: valor }));
  const alerta = erro && (
    <p role="alert" className={ERRO}>
      {erro}
    </p>
  );

  if (etapa === 'pronto') {
    return (
      <div className="mt-6 max-w-xl space-y-4">
        <h2 ref={titulo} tabIndex={-1} className="texto-secao text-2xl text-marinho">
          {desfecho ? 'Este e-mail já está com a loja' : 'Pedido enviado'}
        </h2>
        <p role="status" className={AVISO}>
          {desfecho?.mensagem ?? 'Recebemos seu pedido de cadastro. A loja vai analisar e você recebe um e-mail quando ele for aprovado.'}
        </p>
        {desfecho?.tipo === 'ja-cadastrado' ? (
          <Link href="/entrar" className={BOTAO}>
            Entrar
          </Link>
        ) : (
          <Link href="/" className={LINK}>
            Voltar ao catálogo
          </Link>
        )}
      </div>
    );
  }

  if (etapa === 'codigo') {
    return (
      <form noValidate onSubmit={confirmar} className="mt-6 max-w-md space-y-4">
        <h2 ref={titulo} tabIndex={-1} className="texto-secao text-2xl text-marinho">
          Confirme o e-mail
        </h2>
        <p role="status" className={AVISO}>
          Mandamos um código de 6 números para {normalizarDadosDoCliente(dados).email}. Ele chega em até um minuto; confira também o spam.
        </p>
        <CampoDoCodigo valor={codigo} aoMudar={setCodigo} />
        <div className="flex flex-wrap gap-2">
          <button type="submit" disabled={ocupado} className={BOTAO}>
            Confirmar pedido
          </button>
          <button
            type="button"
            onClick={() => {
              setErro(null);
              setEtapa('formulario');
            }}
            className={BOTAO_SECUNDARIO}
          >
            Corrigir os dados
          </button>
        </div>
        {alerta}
      </form>
    );
  }

  return (
    <form noValidate onSubmit={enviar} className="mt-6 max-w-3xl space-y-5">
      <p>
        Para ver os preços e fazer pedidos com os dados da empresa já preenchidos. A loja analisa o pedido e avisa por e-mail. Já tem
        cadastro?{' '}
        <Link href="/entrar" className={LINK}>
          Entrar
        </Link>
        .
      </p>
      <CamposDoCliente prefixo="cadastro" dados={dados} erros={erros} aoMudar={mudar} />
      <div>
        <label className="flex items-start gap-3">
          <input
            id="cadastro-aceite"
            type="checkbox"
            checked={aceite}
            onChange={(e) => setAceite(e.target.checked)}
            aria-invalid={faltaAceite ? true : undefined}
            aria-describedby={faltaAceite ? 'cadastro-aceite-erro' : undefined}
            className="mt-1 size-5 shrink-0 accent-marinho"
          />
          <span>
            Li a{' '}
            <Link href="/privacidade" className={LINK}>
              Política de Privacidade
            </Link>{' '}
            e concordo com o uso destes dados para o cadastro e os pedidos.
          </span>
        </label>
        {faltaAceite && (
          <p id="cadastro-aceite-erro" className="mt-1 text-sm text-erro">
            Marque que leu a Política de Privacidade para enviar.
          </p>
        )}
      </div>
      <VerificacaoContraRobos key={rodada} chave={chave} aoMudar={setToken} />
      <button type="submit" disabled={ocupado} className={BOTAO}>
        Enviar pedido de cadastro
      </button>
      {alerta}
      <p className="text-sm">
        Dúvidas?{' '}
        <a href={linkWhatsApp(whatsapp)} className={LINK}>
          Fale com a loja pelo WhatsApp
        </a>
        .
      </p>
    </form>
  );
}
````

`src/app/(site)/entrar/page.tsx`:

````tsx
import type { Metadata } from 'next';
import { AreaIndisponivel } from '@/componentes/clientes/AreaIndisponivel';
import { TelaDeEntrar } from '@/componentes/clientes/TelaDeEntrar';
import { chaveDoTurnstile } from '@/lib/clientes/area';
import { obterConteudo } from '@/lib/conteudo/carregar';
import { metadadosDaPagina, textosDoSite } from '@/lib/site/metadados';

export function generateMetadata(): Metadata {
  const textos = textosDoSite(obterConteudo().config);
  return {
    ...metadadosDaPagina({ titulo: 'Entrar', descricao: 'Entre com o e-mail do cadastro para ver os preços e fazer pedidos com os dados da empresa já preenchidos.', caminho: '/entrar', imagem: null }, textos),
    // Página da área do cliente: fora do sitemap e dos buscadores (o _headers também manda o X-Robots-Tag).
    robots: { index: false, follow: true },
  };
}

export default function Pagina() {
  const chave = chaveDoTurnstile();
  const { whatsapp } = obterConteudo().config.loja;
  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
      <h1 className="texto-display text-[clamp(2.75rem,7vw,5rem)] text-marinho">Entrar</h1>
      {chave ? <TelaDeEntrar chave={chave} whatsapp={whatsapp} /> : <AreaIndisponivel whatsapp={whatsapp} />}
    </div>
  );
}
````

`src/app/(site)/cadastro/page.tsx`:

````tsx
import type { Metadata } from 'next';
import { AreaIndisponivel } from '@/componentes/clientes/AreaIndisponivel';
import { TelaDeCadastro } from '@/componentes/clientes/TelaDeCadastro';
import { chaveDoTurnstile } from '@/lib/clientes/area';
import { obterConteudo } from '@/lib/conteudo/carregar';
import { metadadosDaPagina, textosDoSite } from '@/lib/site/metadados';

export function generateMetadata(): Metadata {
  const textos = textosDoSite(obterConteudo().config);
  return {
    ...metadadosDaPagina({ titulo: 'Pedir cadastro', descricao: 'Peça o cadastro da sua empresa no catálogo online da loja.', caminho: '/cadastro', imagem: null }, textos),
    // Página da área do cliente: fora do sitemap e dos buscadores (o _headers também manda o X-Robots-Tag).
    robots: { index: false, follow: true },
  };
}

export default function Pagina() {
  const chave = chaveDoTurnstile();
  const { whatsapp } = obterConteudo().config.loja;
  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
      <h1 className="texto-display text-[clamp(2.75rem,7vw,5rem)] text-marinho">Pedir cadastro</h1>
      {chave ? <TelaDeCadastro chave={chave} whatsapp={whatsapp} /> : <AreaIndisponivel whatsapp={whatsapp} />}
    </div>
  );
}
````

- [ ] **Passo 4: rode e veja passar**

```bash
npx vitest run src/componentes/clientes/TelaDeCadastro.test.tsx src/componentes/clientes/TelaDeEntrar.test.tsx src/lib/precos/isolamento.test.ts
npx tsc --noEmit
```

Esperado: `Test Files  3 passed (3)` e `Tests  13 passed (13)`; `tsc` sem saída.

- [ ] **Passo 5: commit**

```bash
git add src
git commit -m "feat: as páginas Entrar (código de 6 números por e-mail) e Pedir cadastro (com o aceite da Política e a confirmação do e-mail)"
```

---

### Task 8: Minha conta no site

**`TelaDaConta`:**
- sem o sinal, vai direto para `/entrar?voltar=%2Fconta`, sem chamar a API;
- com o sinal, carrega a conta uma vez, ao abrir. Recarregar depois é só pelos botões: no protótipo, um efeito que recarregava a cada renderização apagava o "Dados salvos.";
- o e-mail e o CNPJ aparecem só para leitura, com "Para mudar o e-mail ou o CNPJ, fale com a loja.";
- "Salvar alterações" grava; um 409 oferece "Recarregar os dados";
- um 401 (bloqueado, ou a sessão acabou) leva para Entrar;
- tem "Sair" e "Excluir minha conta…", que pede confirmação.

**Arquivos:**
- Criar: `src/componentes/clientes/TelaDaConta.tsx` e `src/app/(site)/conta/page.tsx`
- Testes: `src/componentes/clientes/TelaDaConta.test.tsx`

**Interfaces:**
- Consome: as Tasks 6 e 7; `DialogoConfirmacao` (`src/componentes/comum/`).
- Produz: `TelaDaConta({ api? })`.

- [ ] **Passo 1: escreva o teste**

`src/componentes/clientes/TelaDaConta.test.tsx`:

````tsx
// @vitest-environment jsdom
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { alterarCliente, mudarSituacao, obterCliente } from '@/lib/api/clientes-no-banco';
import { criarApiDoSite } from '@/lib/clientes/api-do-site';
import { armazemDoSinal } from '@/lib/clientes/sinal';
import { CLIENTE_VALIDO } from '@/lib/clientes/teste-clientes';
import { TOKEN_DO_TURNSTILE_DE_TESTE } from '@/lib/clientes/turnstile';
import { criarSiteDeTeste } from '@/lib/clientes/teste-site';
import { TelaDaConta } from './TelaDaConta';

const substituir = vi.fn();
const empurrar = vi.fn();
vi.mock('next/navigation', () => ({ useRouter: () => ({ replace: substituir, push: empurrar }), usePathname: () => '/conta' }));

const EMAIL = 'compras@boavista.com.br';

beforeEach(() => {
  substituir.mockClear();
  empurrar.mockClear();
  act(() => armazemDoSinal.apagar());
});

/** Um cliente que entrou pelo site: a API da tela usa o sinal de verdade do navegador. */
async function entrou() {
  const site = await criarSiteDeTeste();
  const cliente = await site.cadastrar();
  const api = criarApiDoSite(site.buscar);
  await api.pedirCodigo({ email: EMAIL, finalidade: 'entrar', turnstile: TOKEN_DO_TURNSTILE_DE_TESTE });
  await act(async () => void (await api.entrar(EMAIL, (await site.ultimoCodigo(EMAIL))!)));
  render(<TelaDaConta api={api} />);
  await screen.findByRole('heading', { name: 'Dados da empresa' }, { timeout: 10_000 });
  return { site, cliente, api };
}

describe('TelaDaConta', () => {
  it('sem ter entrado, vai direto para Entrar, sem chamar a API', async () => {
    const site = await criarSiteDeTeste();
    const buscar = vi.fn(site.buscar);
    render(<TelaDaConta api={criarApiDoSite(buscar)} />);
    await waitFor(() => expect(substituir).toHaveBeenCalledWith('/entrar?voltar=%2Fconta'));
    expect(buscar).not.toHaveBeenCalled();
  });

  it('mostra os dados com o e-mail e o CNPJ só para leitura, com a dica de falar com a loja', async () => {
    await entrou();
    expect(screen.getByText('Boa Vista Agro')).toBeInTheDocument();
    expect(screen.getByLabelText('CNPJ')).toHaveValue('11.222.333/0001-81');
    expect(screen.getByLabelText('CNPJ')).toHaveAttribute('readonly');
    expect(screen.getByLabelText('E-mail')).toHaveAttribute('readonly');
    expect(screen.getByLabelText('E-mail')).toHaveAccessibleDescription('Para mudar o e-mail ou o CNPJ, fale com a loja.');
    expect(screen.getByLabelText('CEP')).toHaveValue('89665-000');
  });

  it('salvar grava na hora e diz "Dados salvos."', async () => {
    const { site, cliente } = await entrou();
    fireEvent.change(screen.getByLabelText('Contato'), { target: { value: 'Ana Lima' } });
    fireEvent.click(screen.getByRole('button', { name: 'Salvar alterações' }));
    expect(await screen.findByText('Dados salvos.')).toBeInTheDocument();
    expect((await obterCliente(site.banco, cliente.id))?.dados.contato).toBe('Ana Lima');
  });

  it('se a loja mudou o cadastro depois que a tela abriu, avisa e oferece recarregar', async () => {
    const { site, cliente } = await entrou();
    site.avancar(1000);
    await alterarCliente(site.banco, cliente.id, { ...CLIENTE_VALIDO, cidade: 'Joaçaba' }, 'lojista', site.deps.agora(), Date.parse(cliente.alteradoEm));
    fireEvent.change(screen.getByLabelText('Contato'), { target: { value: 'Ana Lima' } });
    fireEvent.click(screen.getByRole('button', { name: 'Salvar alterações' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Os seus dados mudaram em outra tela.');
    fireEvent.click(screen.getByRole('button', { name: 'Recarregar os dados' }));
    await waitFor(() => expect(screen.getByLabelText('Cidade')).toHaveValue('Joaçaba'));
  });

  it('a loja bloqueou: a próxima chamada leva para Entrar e apaga o sinal', async () => {
    const { site, cliente } = await entrou();
    await mudarSituacao(site.banco, cliente.id, 'ativo', 'bloqueado', null, site.deps.agora());
    fireEvent.click(screen.getByRole('button', { name: 'Salvar alterações' }));
    await waitFor(() => expect(substituir).toHaveBeenCalledWith('/entrar?voltar=%2Fconta'));
    expect(armazemDoSinal.obter()).toBeNull();
  });

  it('"Excluir minha conta…" pede confirmação, apaga tudo e volta ao início', async () => {
    const { site } = await entrou();
    fireEvent.click(screen.getByRole('button', { name: 'Excluir minha conta…' }));
    const dialogo = screen.getByRole('dialog', { name: 'Excluir a sua conta?' });
    fireEvent.click(within(dialogo).getByRole('button', { name: 'Excluir minha conta' }));
    await waitFor(() => expect(substituir).toHaveBeenCalledWith('/'));
    expect([site.banco.ler('SELECT * FROM clientes'), armazemDoSinal.obter()]).toEqual([[], null]);
  });

  it('"Sair" apaga a sessão e o sinal e volta ao início', async () => {
    const { site } = await entrou();
    fireEvent.click(screen.getByRole('button', { name: 'Sair' }));
    await waitFor(() => expect(empurrar).toHaveBeenCalledWith('/'));
    expect([site.banco.ler('SELECT * FROM sessoes'), armazemDoSinal.obter()]).toEqual([[], null]);
  });
});
````

- [ ] **Passo 2: rode e veja falhar**

```bash
npx vitest run src/componentes/clientes/TelaDaConta.test.tsx
```

Esperado: `Test Files  1 failed (1)` e `Tests  no tests`: a tela ainda não existe.

- [ ] **Passo 3: a tela e a página**

`src/componentes/clientes/TelaDaConta.tsx`:

````tsx
'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import { DialogoConfirmacao } from '@/componentes/comum/DialogoConfirmacao';
import type { ContaDoCliente } from '@/lib/api/tipos';
import { criarApiDoSite, ErroDaApi, type ApiDoSite } from '@/lib/clientes/api-do-site';
import { CAMPOS_DO_CLIENTE, dadosParaMostrar, validarDadosDoCliente, type CampoDoCliente, type DadosDoCliente } from '@/lib/clientes/dados';
import { armazemDoSinal } from '@/lib/clientes/sinal';
import { CamposDoCliente } from './CamposDoCliente';
import { AVISO, BOTAO, BOTAO_SECUNDARIO, ERRO, LINK } from './classes';

const ENTRAR = '/entrar?voltar=%2Fconta';
const COM_A_LOJA = 'Para mudar o e-mail ou o CNPJ, fale com a loja.';

type Aviso = { texto: string; erro: boolean; recarregar?: boolean };

/**
 * "Minha conta" (spec da fase 8, §7.8): os dados da empresa, que o cliente corrige na hora (menos o e-mail e o CNPJ), "Sair" e
 * "Excluir minha conta". Sem o sinal de quem entrou, nem chama a API: vai direto para Entrar.
 */
export function TelaDaConta({ api: apiDada }: { api?: ApiDoSite }) {
  const router = useRouter();
  const [api] = useState(() => apiDada ?? criarApiDoSite());
  const [conta, setConta] = useState<ContaDoCliente | null>(null);
  const [dados, setDados] = useState<DadosDoCliente | null>(null);
  const [tentou, setTentou] = useState(false);
  const [aviso, setAviso] = useState<Aviso | null>(null);
  const [ocupado, setOcupado] = useState(false);
  const [excluindo, setExcluindo] = useState(false);

  /** A sessão acabou (ou a loja bloqueou): o sinal já foi apagado pela API, e a pessoa entra de novo. */
  const tratar = useCallback(
    (e: unknown, recarregar = false) => {
      if (e instanceof ErroDaApi && e.status === 401) return router.replace(ENTRAR);
      setAviso({ texto: e instanceof ErroDaApi ? e.message : 'Algo deu errado. Tente de novo.', erro: true, recarregar });
    },
    [router],
  );

  const carregar = useCallback(async () => {
    setAviso(null);
    try {
      const lida = await api.conta();
      setConta(lida);
      setDados(dadosParaMostrar(lida.dados));
      setTentou(false);
    } catch (e) {
      tratar(e, true);
    }
  }, [api, tratar]);

  // Uma vez, ao abrir: recarregar depois é só pelos botões (senão um "Dados salvos." sumiria na próxima renderização).
  const abriu = useRef(false);
  useEffect(() => {
    if (abriu.current) return;
    abriu.current = true;
    if (!armazemDoSinal.obter()) router.replace(ENTRAR);
    else void carregar();
  }, [carregar, router]);

  if (!conta || !dados) {
    return (
      <div className="mt-6">
        {aviso ? (
          <div role="alert" className={ERRO}>
            <p>{aviso.texto}</p>
            <button type="button" onClick={() => void carregar()} className={`${BOTAO_SECUNDARIO} mt-3`}>
              Tentar de novo
            </button>
          </div>
        ) : (
          <p role="status" className="font-mono text-xs uppercase text-cinza">
            Carregando a sua conta…
          </p>
        )}
      </div>
    );
  }

  const erros = tentou ? validarDadosDoCliente(dados) : {};

  async function salvar(e: FormEvent) {
    e.preventDefault();
    if (!dados || !conta) return;
    setTentou(true);
    setAviso(null);
    const encontrados = validarDadosDoCliente(dados);
    const primeiro = CAMPOS_DO_CLIENTE.find(({ campo }) => encontrados[campo]);
    if (primeiro) return document.getElementById(`conta-${primeiro.campo}`)?.focus();
    setOcupado(true);
    try {
      const salva = await api.salvarDados(dados, conta.alteradoEm);
      setConta(salva);
      setDados(dadosParaMostrar(salva.dados));
      setTentou(false);
      setAviso({ texto: 'Dados salvos.', erro: false });
    } catch (falha) {
      tratar(falha, falha instanceof ErroDaApi && falha.status === 409);
    } finally {
      setOcupado(false);
    }
  }

  async function sair() {
    try {
      await api.sair();
    } catch {
      armazemDoSinal.apagar();
    }
    router.push('/');
  }

  async function excluir() {
    setExcluindo(false);
    try {
      await api.excluirConta();
      router.replace('/');
    } catch (falha) {
      tratar(falha);
    }
  }

  const mudar = (campo: CampoDoCliente, valor: string) => setDados((atual) => (atual ? { ...atual, [campo]: valor } : atual));

  return (
    <div className="mt-6 max-w-3xl space-y-8">
      <p className="text-lg">
        Olá, <strong>{conta.nome}</strong>. Os dados abaixo vão preenchidos nos seus pedidos.
      </p>
      <form noValidate onSubmit={salvar} className="space-y-5" aria-labelledby="conta-dados">
        <h2 id="conta-dados" className="texto-secao text-2xl text-marinho">
          Dados da empresa
        </h2>
        <CamposDoCliente prefixo="conta" dados={dados} erros={erros} aoMudar={mudar} somenteLeitura={{ email: COM_A_LOJA, cnpj: COM_A_LOJA }} />
        <button type="submit" disabled={ocupado} className={BOTAO}>
          Salvar alterações
        </button>
      </form>
      {aviso && (
        <div role={aviso.erro ? 'alert' : 'status'} className={aviso.erro ? ERRO : AVISO}>
          <p>{aviso.texto}</p>
          {aviso.recarregar && (
            <button type="button" onClick={() => void carregar()} className={`${BOTAO_SECUNDARIO} mt-3`}>
              Recarregar os dados
            </button>
          )}
        </div>
      )}
      <section aria-labelledby="conta-acesso" className="space-y-3 border-t-2 border-marinho pt-6">
        <h2 id="conta-acesso" className="texto-secao text-2xl text-marinho">
          Acesso e privacidade
        </h2>
        <p className="text-sm">
          Como os seus dados são usados está na{' '}
          <Link href="/privacidade" className={LINK}>
            Política de privacidade
          </Link>
          .
        </p>
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={() => void sair()} className={BOTAO_SECUNDARIO}>
            Sair
          </button>
          <button type="button" onClick={() => setExcluindo(true)} className={`${BOTAO_SECUNDARIO} border-erro text-erro`}>
            Excluir minha conta…
          </button>
        </div>
      </section>
      <DialogoConfirmacao aberto={excluindo} titulo="Excluir a sua conta?" confirmar="Excluir minha conta" aoConfirmar={() => void excluir()} aoFechar={() => setExcluindo(false)}>
        <p>Os dados da empresa são apagados na hora, e você sai do site. Para voltar a ver os preços, é preciso pedir um cadastro novo.</p>
      </DialogoConfirmacao>
    </div>
  );
}
````

`src/app/(site)/conta/page.tsx`:

````tsx
import type { Metadata } from 'next';
import { AreaIndisponivel } from '@/componentes/clientes/AreaIndisponivel';
import { TelaDaConta } from '@/componentes/clientes/TelaDaConta';
import { areaDoClienteLigada } from '@/lib/clientes/area';
import { obterConteudo } from '@/lib/conteudo/carregar';
import { metadadosDaPagina, textosDoSite } from '@/lib/site/metadados';

export function generateMetadata(): Metadata {
  const textos = textosDoSite(obterConteudo().config);
  return {
    ...metadadosDaPagina({ titulo: 'Minha conta', descricao: 'Os dados da sua empresa no catálogo online.', caminho: '/conta', imagem: null }, textos),
    // Página pessoal: fora do sitemap e dos buscadores (o _headers também manda o X-Robots-Tag).
    robots: { index: false, follow: false },
  };
}

export default function Conta() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
      <h1 className="texto-display text-[clamp(2.75rem,7vw,5rem)] text-marinho">Minha conta</h1>
      {areaDoClienteLigada() ? <TelaDaConta /> : <AreaIndisponivel whatsapp={obterConteudo().config.loja.whatsapp} />}
    </div>
  );
}
````

- [ ] **Passo 4: rode e veja passar**

```bash
npx vitest run src/componentes/clientes/TelaDaConta.test.tsx
npx tsc --noEmit
```

Esperado: `Test Files  1 passed (1)` e `Tests  7 passed (7)`; `tsc` sem saída.

- [ ] **Passo 5: commit**

```bash
git add src
git commit -m "feat: Minha conta no site: os dados da empresa (o e-mail e o CNPJ só a loja muda), sair e excluir a conta"
```

---

### Task 9: de ponta a ponta, o passo a passo para ligar e a conferência no ar

**A conferência no ar:** o `npm run conferir` ganha a 15ª, "API da área do cliente" (`/api/cliente/conta`):
- 401 sem a sessão do cliente;
- com o banco ainda desligado, passa dizendo "no ar, ainda sem o banco".

**`docs/operacao.md`:**
- a introdução da seção 11 muda;
- a 11.2 manda ligar o Resend só na hora da 11.4;
- **11.3, "Segredo dos códigos e verificação contra robôs":** o `CLIENTE_SEGREDO` e o widget do Turnstile, com o `TURNSTILE_SECRET`;
- **11.4, "Ligar a área do cliente":**
  - a ordem: o banco (11.1), os segredos (11.3), o Resend (11.2) e, por último, a `NEXT_PUBLIC_TURNSTILE_SITE_KEY`;
  - a conferência do D1 de verdade (e-mail repetido, bloquear, excluir);
  - a conferência de ponta a ponta com um e-mail do João;
- uma linha nova nos limites (o Turnstile) e três nos problemas comuns;
- "15 de 15".

**O guia do painel:** cita a razão social e o CNPJ em Configurações.

**Os testes de ponta a ponta:**
- **`e2e/area-do-cliente.spec.ts`** (site estático, no computador e no celular):
  - o visitante anônimo não faz nenhuma chamada a `/api`;
  - "Entrar" leva a `/entrar` com o `voltar`;
  - o cabeçalho cabe em 320 e 360 px, e o nome de quem entrou aparece no "Menu";
  - o axe passa em `/entrar`, `/cadastro` e `/privacidade`, e as duas primeiras têm `noindex`;
  - o rodapé leva à Política.
- **`e2e/painel/area-do-cliente.spec.ts`** (projeto `painel`, porta 4175, em série):
  - cadastro, aprovação no painel, entrar, Minha conta, bloquear e desbloquear, e excluir.

  Ele fica fora do projeto `telas` porque o fluxo cria um pedido pendente que mexeria no número de pendentes de `clientes.spec.ts`. No protótipo, os dois no mesmo servidor fizeram o teste da tela Clientes falhar.
- **`celular.spec.ts` e `vitrine.spec.ts`** passam a abrir o "Menu", não mais "Linhas".

**Arquivos:**
- Criar: `e2e/area-do-cliente.spec.ts` e `e2e/painel/area-do-cliente.spec.ts`
- Modificar: `e2e/celular.spec.ts`, `e2e/vitrine.spec.ts`, `scripts/conferir/conferir.ts`, `docs/operacao.md`, `docs/guia-do-painel.md` e `README.md`
- Testes: modificar `scripts/conferir/conferir.test.ts` e `scripts/documentos.test.ts`

**Interfaces:**
- Consome: as Tasks 1 a 8; `/__teste/emails` e `entrarNoPainel` (8b1).
- Produz: nada que outra tarefa use.

- [ ] **Passo 1: escreva os testes da conferência e dos documentos**

````diff
diff --git a/scripts/conferir/conferir.test.ts b/scripts/conferir/conferir.test.ts
index b21732b..f93db6d 100644
--- a/scripts/conferir/conferir.test.ts
+++ b/scripts/conferir/conferir.test.ts
@@ -27,6 +27,7 @@ function siteCerto(): Record<string, Resposta> {
     'GET /robots.txt': { cabecalhos: { 'content-type': 'text/plain' }, corpo: `User-Agent: *\nAllow: /\n\nSitemap: ${BASE}/sitemap.xml\n` },
     'GET /sitemap.xml': { cabecalhos: { 'content-type': 'application/xml' }, corpo: `<urlset><url><loc>${BASE}/</loc></url></urlset>` },
     'GET /api/estado': { status: 401, cabecalhos: { ...JSON_, 'cache-control': 'no-store' }, corpo: JSON.stringify({ erro: 'nao-autenticado', mensagem: 'Entre com a senha para continuar.' }) },
+    'GET /api/cliente/conta': { status: 401, cabecalhos: { ...JSON_, 'cache-control': 'no-store' }, corpo: JSON.stringify({ erro: 'nao-autenticado', mensagem: 'Entre com o seu e-mail para continuar.' }) },
     'GET /api/clientes/lista': { status: 401, cabecalhos: { ...JSON_, 'cache-control': 'no-store' }, corpo: JSON.stringify({ erro: 'nao-autenticado', mensagem: 'Entre com a senha para continuar.' }) },
     'POST /api/login': { status: 403, cabecalhos: JSON_, corpo: JSON.stringify({ erro: 'origem-invalida', mensagem: 'Requisição de outra origem.' }) },
   };
@@ -70,6 +71,7 @@ describe('conferirSite', () => {
       'SITE_URL no sitemap e no robots.txt',
       'API (Pages Functions)',
       'API da tela Clientes',
+      'API da área do cliente',
       'Variáveis do painel na Cloudflare',
     ]);
     expect(lista.find((c) => c.item === 'API da tela Clientes')?.detalhe).toBe('a lista dos clientes só abre com a sessão do painel (401 sem ela)');
@@ -85,6 +87,14 @@ describe('conferirSite', () => {
     expect((await conferir()).find((c) => c.item === 'Preços fora do site público')?.detalhe).toBe('precos.json não é servido (404)');
   });
 
+  it('a área do cliente sem o banco ligado ainda conta como no ar (as Functions respondem dizendo o que falta)', async () => {
+    const lista = await conferir((site) => {
+      site['GET /api/cliente/conta'] = { status: 500, cabecalhos: { ...JSON_, 'cache-control': 'no-store' }, corpo: JSON.stringify({ erro: 'configuracao', mensagem: 'Falta configurar na Cloudflare: DB.' }) };
+    });
+    expect(falhas(lista)).toEqual([]);
+    expect(lista.find((c) => c.item === 'API da área do cliente')?.detalhe).toBe('no ar, ainda sem o banco: Falta configurar na Cloudflare: DB.');
+  });
+
   it('não segue redirecionamentos: o endereço tem de responder ele mesmo', async () => {
     const pedidos: string[] = [];
     await conferirSite(BASE, buscarDe(siteCerto(), pedidos));
@@ -119,6 +129,16 @@ describe('conferirSite', () => {
       (s) => void delete s['GET /api/clientes/lista'],
       'API da tela Clientes: respondeu 404 sem JSON: as Functions da tela Clientes não estão no ar (confira a pasta functions/api/clientes/)',
     ],
+    [
+      'sem as Functions da área do cliente (deploy anterior à fase 8b2)',
+      (s) => void delete s['GET /api/cliente/conta'],
+      'API da área do cliente: respondeu 404 sem JSON: as Functions da área do cliente não estão no ar (confira a pasta functions/api/cliente/)',
+    ],
+    [
+      'a conta do cliente aberta sem sessão',
+      (s) => void (s['GET /api/cliente/conta'] = { cabecalhos: JSON_, corpo: '{"nome":"x"}' }),
+      'API da área do cliente: respondeu 200 (sem código), esperado 401 nao-autenticado',
+    ],
     [
       'a lista dos clientes aberta sem sessão',
       (s) => void (s['GET /api/clientes/lista'] = { cabecalhos: JSON_, corpo: '{"clientes":[]}' }),
````

````diff
diff --git a/scripts/documentos.test.ts b/scripts/documentos.test.ts
index 5dc522a..eba4ee9 100644
--- a/scripts/documentos.test.ts
+++ b/scripts/documentos.test.ts
@@ -98,10 +98,11 @@ describe('docs/operacao.md, conferência final (2.9)', () => {
 });
 
 describe('docs/operacao.md, 11.2 (Resend)', () => {
-  it('manda ligar o Resend só depois que a página /entrar do site existir, porque os e-mails convidam o cliente para ela', () => {
+  it('manda ligar o Resend só na hora de ligar a área do cliente (11.4), porque os e-mails convidam o cliente para /entrar', () => {
     const secao = ler('docs/operacao.md').split('### 11.2')[1] ?? '';
     const antesDosPassos = secao.split('\n1. ')[0];
-    expect(antesDosPassos).toMatch(/só .*`\/entrar`/);
+    expect(antesDosPassos).toMatch(/só na hora de ligar a área do cliente, na ordem da seção 11\.4/);
+    expect(antesDosPassos).toContain('`/entrar`');
     const aviso = ler('docs/guia-do-painel.md')
       .split('\n')
       .find((linha) => linha.startsWith('- **Antes de a área do cliente entrar no ar'));
@@ -117,3 +118,13 @@ describe('docs/operacao.md, 12 (incidente com dados de clientes)', () => {
     expect(ler('docs/operacao.md')).toContain('12. [Incidente com dados de clientes](#12-incidente-com-dados-de-clientes)');
   });
 });
+
+describe('docs/operacao.md, 11.4 (ligar a área do cliente)', () => {
+  it('a chave pública do Turnstile, que liga o "Entrar" do site, é o último passo, depois do banco, dos segredos e do Resend', () => {
+    const secao = ler('docs/operacao.md').split('### 11.4 Ligar a área do cliente')[1]?.split('## 12.')[0] ?? '';
+    const ordem = ['seção 11.1', 'seção 11.3', 'seção 11.2', 'NEXT_PUBLIC_TURNSTILE_SITE_KEY'].map((trecho) => secao.indexOf(trecho));
+    expect(ordem.every((posicao) => posicao >= 0)).toBe(true);
+    expect([...ordem].sort((a, b) => a - b)).toEqual(ordem);
+    expect(secao).toContain('Já existe um cliente com este e-mail');
+  });
+});
````

- [ ] **Passo 2: rode e veja falhar**

```bash
npx vitest run scripts/conferir/conferir.test.ts scripts/documentos.test.ts
```

Esperado: `Test Files  2 failed (2)` e `Tests  6 failed | 43 passed (49)`: a lista ainda tem 14 conferências, e a operação ainda não tem a 11.3 e a 11.4.

- [ ] **Passo 3: a conferência, a operação, o guia e o README**

````diff
diff --git a/scripts/conferir/conferir.ts b/scripts/conferir/conferir.ts
index 8904b3c..b87c2f0 100644
--- a/scripts/conferir/conferir.ts
+++ b/scripts/conferir/conferir.ts
@@ -155,6 +155,20 @@ const CONFERENCIAS: [string, Conferir][] = [
       return erros.length > 0 ? erros : 'a lista dos clientes só abre com a sessão do painel (401 sem ela)';
     },
   ],
+  [
+    'API da área do cliente',
+    async ({ pedir }) => {
+      // As Functions em functions/api/cliente/ (fase 8b2): sem a sessão do cliente, a conta não abre, nem com o banco desligado
+      // (aí a resposta diz o que falta configurar, e isso também vale: as Functions estão no ar).
+      const r = await pedir('/api/cliente/conta');
+      const corpo = (await r.json().catch(() => null)) as { erro?: string; mensagem?: string } | null;
+      if (!corpo) return [`respondeu ${r.status} sem JSON: as Functions da área do cliente não estão no ar (confira a pasta functions/api/cliente/)`];
+      if (corpo.erro === 'configuracao') return cache(r, 'no-store').length > 0 ? cache(r, 'no-store') : `no ar, ainda sem o banco: ${corpo.mensagem}`;
+      if (r.status !== 401 || corpo.erro !== 'nao-autenticado') return [`respondeu ${r.status} (${corpo.erro ?? 'sem código'}), esperado 401 nao-autenticado`];
+      const erros = cache(r, 'no-store');
+      return erros.length > 0 ? erros : 'a conta do cliente só abre com a sessão dele (401 sem ela)';
+    },
+  ],
   [
     'Variáveis do painel na Cloudflare',
     async ({ pedir }) => {
````

````diff
diff --git a/docs/operacao.md b/docs/operacao.md
index 367dde8..3b7ffd7 100644
--- a/docs/operacao.md
+++ b/docs/operacao.md
@@ -141,9 +141,9 @@ Se o `SITE_URL` não for o endereço real do site, o `npm run conferir` (2.6) ac
 npm run conferir -- https://<projeto>.pages.dev
 ```
 
-Tem de terminar em **"14 de 14 conferências passaram."**
+Tem de terminar em **"15 de 15 conferências passaram."**
 - Se "Variáveis do painel na Cloudflare" falhar, a mensagem diz quais faltam.
-- Se "API (Pages Functions)" ou "API da tela Clientes" falhar com 404, as Functions não foram publicadas: confira se a pasta `functions/` (com a subpasta `functions/api/clientes/`) está no repositório e o log do build.
+- Se "API (Pages Functions)", "API da tela Clientes" ou "API da área do cliente" falhar com 404, as Functions não foram publicadas: confira se a pasta `functions/` (com as subpastas `functions/api/clientes/` e `functions/api/cliente/`) está no repositório e o log do build.
 - Se só "Navegação entre páginas (segmentos do Next)" falhar, o site funciona (cada clique carrega a página inteira, um pouco mais devagar): anote e siga; quem cuida do código vê depois.
 
 ### 2.7 Entrar no painel
@@ -243,7 +243,7 @@ Quando o token vence, o painel não abre: mostra "Não foi possível abrir o pai
    - Se o DNS do domínio estiver na Cloudflare, a Cloudflare cria o registro sozinha.
    - Se estiver em outro lugar, crie no provedor o registro **CNAME** que a Cloudflare mostrar (`catalogo` → `<projeto>.pages.dev`) e espere a verificação (de minutos a horas).
 2. Troque `SITE_URL` (Production e Preview) pelo endereço novo, com `https://`, e use **Retry deployment**: os QR codes e os botões de pedido dos PDFs, o sitemap e as prévias dos links passam a usar o domínio.
-3. `npm run conferir -- https://catalogo.pacce.com.br` tem de dar 14 de 14.
+3. `npm run conferir -- https://catalogo.pacce.com.br` tem de dar 15 de 15.
 4. No painel, entre de novo (a sessão é por endereço).
 5. **Regra contra tentativas em rajada** (só com a zona do domínio na Cloudflare): **Security** → **WAF** → **Rate limiting rules** → **Create rule**:
    - *If incoming requests match:* **URI Path** *equals* `/api/login`;
@@ -271,7 +271,8 @@ O endereço `<projeto>.pages.dev` continua funcionando. Para mandar quem chega p
 | Workers KV | 1.000 gravações e 100.000 leituras por dia | só as senhas erradas gravam |
 | API do GitHub | 5.000 requisições por hora com o token | umas 6 por publicação |
 | D1 (banco dos clientes) | 500 MB por banco, 5 milhões de linhas lidas e 100.000 gravadas por dia | a tela Clientes: dezenas de clientes cabem com muita folga |
-| Resend (e-mails) | 3.000 por mês e 100 por dia | um e-mail por aprovação, boas-vindas ou recusa |
+| Resend (e-mails) | 3.000 por mês e 100 por dia | um e-mail por aprovação, boas-vindas ou recusa, por código pedido e por pedido de cadastro |
+| Turnstile (verificação contra robôs) | grátis, sem limite de verificações | uma verificação por pedido de código |
 | Custo | **R$ 0** | nenhum cartão cadastrado; a conta mostra o plano Free |
 
 ## 9. CPU das Functions e as iterações da senha
@@ -307,11 +308,14 @@ O endereço `<projeto>.pages.dev` continua funcionando. Para mandar quem chega p
 | O `npm run conferir` acusa o `SITE_URL` (o `robots.txt` e o sitemap citam outro endereço) | a variável tem um endereço diferente do real, ou o de exemplo | corrija o `SITE_URL` em Production e em Preview (seção 2.5) e use **Retry deployment** |
 | A tela Clientes diz "A lista de clientes ainda não foi ligada" | o banco D1 não foi criado ou não está ligado como `DB` em Production (nas prévias ele nunca fica ligado) | seção 11.1 |
 | A tela Clientes avisa "Os e-mails ainda não estão ligados" | falta a chave `RESEND_API_KEY` | seção 11.2 |
+| No site, "Não deu para confirmar que você não é um robô" | a verificação contra robôs não passou, ou o `TURNSTILE_SECRET` não é o par da chave pública (seção 11.3) | recarregue a página; se repetir para todos, confira as duas chaves do Turnstile |
+| O cliente diz que o código não chega | o e-mail não tem cadastro aprovado (a tela é a mesma de propósito), foi para o spam, ou o Resend está desligado ou no limite do dia | confira na tela Clientes se ele está ativo e com o e-mail certo; se estiver, peça que olhe o spam |
+| "Muitos códigos pedidos" ou "Muitos pedidos de cadastro" | o limite contra abuso: 5 códigos por e-mail e 20 por conexão por hora, e 5 pedidos de cadastro por conexão por dia | espere o tempo da mensagem; um cliente de verdade raramente chega lá |
 | "O e-mail não foi enviado; avise o cliente pelo WhatsApp." | limite do dia do Resend (100), domínio que deixou de estar verificado ou Resend fora do ar | avise o cliente; se repetir, confira o domínio e a chave no Resend (seção 11.2) |
 
 ## 11. Área do cliente
 
-A área do cliente (fase 8 da spec) entra no ar em partes. Esta seção cresce a cada parte; por ora, ela liga a tela **Clientes** do painel.
+A área do cliente (fase 8 da spec) entra no ar em partes. Desde a fase 8b2, o site já tem as páginas de entrar, de pedir cadastro e de Minha conta, mas elas só aparecem depois do último passo da seção 11.4. Até lá, o site público continua igual.
 
 ### 11.1 Banco dos clientes (D1)
 
@@ -328,7 +332,7 @@ O D1 guarda um histórico automático de 7 dias (*Time Travel*, no plano grátis
 
 Depende de mexer no DNS de `pacce.com.br`. Até lá, aprovar, cadastrar e recusar funcionam, mas o cliente não recebe o aviso, e a tela Clientes diz isso.
 
-**Faça esta parte só quando a página `/entrar` do site estiver no ar (a fase 8b2).** Os e-mails de aprovação e de boas-vindas trazem o botão "Entrar no catálogo", que leva a essa página, e prometem um código para entrar: antes dela, o cliente clicaria num link que dá "página não encontrada".
+**Faça esta parte só na hora de ligar a área do cliente, na ordem da seção 11.4.** Os e-mails de aprovação e de boas-vindas trazem o botão "Entrar no catálogo", que leva à página `/entrar`, e prometem um código para entrar: com o e-mail ligado e a página ainda desligada, o cliente cairia em "A área do cliente ainda não está disponível".
 
 1. Crie uma conta em `resend.com` (plano Free: 3.000 e-mails por mês e 100 por dia). Confira nos termos se o plano grátis aceita uso comercial.
 2. **Domains** → **Add Domain** → `pacce.com.br`. Escolha a região mais perto do Brasil que aparecer na lista. Deixe desligados o rastreamento de aberturas e de cliques: os e-mails são avisos, e os links não devem passar por outro endereço.
@@ -338,6 +342,48 @@ Depende de mexer no DNS de `pacce.com.br`. Até lá, aprovar, cadastrar e recusa
 6. No projeto da Cloudflare: **Settings** → **Variables and Secrets** → **Production** → **Add** → `RESEND_API_KEY`, tipo *Secret*, com a chave → **Save** → **Retry deployment** (passo 3 da seção 11.1).
 7. **Confira:** o aviso "Os e-mails ainda não estão ligados" some da tela Clientes. Cadastre um cliente de teste com o seu próprio e-mail: o e-mail de boas-vindas chega em até um minuto (olhe também o spam), de `Pacce Coleiras <catalogo@pacce.com.br>`, e a resposta vai para o e-mail da loja em **Configurações**. Depois, exclua o cliente de teste.
 
+### 11.3 Segredo dos códigos e verificação contra robôs (Turnstile)
+
+Não depende do DNS. Os códigos de 6 números ficam guardados com o `CLIENTE_SEGREDO`. A verificação contra robôs (o Turnstile, grátis) protege as telas que mandam e-mail. Os segredos vão direto para a Cloudflare: **nunca para uma conversa, um e-mail ou um print.**
+
+1. Gere o segredo dos códigos numa janela do PowerShell **fora do Claude Code**, como o segredo da sessão (seção 2.4):
+
+   ```bash
+   node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"
+   ```
+2. No projeto da Cloudflare: **Settings** → **Variables and Secrets** → **Production** → **Add** → `CLIENTE_SEGREDO`, tipo *Secret*, com o valor do passo 1.
+3. No painel da Cloudflare, abra **Turnstile** (se não achar, digite "Turnstile" na busca) → **Add widget**:
+   - nome `catalogo`;
+   - em *Hostnames*, `<projeto>.pages.dev` (o endereço principal; com um domínio próprio, acrescente-o também);
+   - *Widget Mode*: **Managed**;
+   - **Create**.
+4. A tela mostra duas chaves. A **Secret Key** vai em **Variables and Secrets** → **Production** → **Add** → `TURNSTILE_SECRET`, tipo *Secret*. A **Site Key** é pública: guarde-a para o último passo da seção 11.4.
+5. **Retry deployment** (passo 3 da seção 11.1).
+
+**Confira:** o `npm run conferir` continua com tudo certo. O site ainda não mostra "Entrar": isso é o último passo da 11.4.
+
+### 11.4 Ligar a área do cliente
+
+A ordem importa: cada passo depende do anterior, e o último é o que faz o "Entrar" aparecer no site.
+
+1. O banco (seção 11.1), se ainda não foi criado. Depois de criá-lo, confira no painel o que o banco de verdade faz:
+   - cadastre dois clientes de teste com o mesmo e-mail: o segundo tem de ser recusado com "Já existe um cliente com este e-mail";
+   - bloqueie e desbloqueie um deles;
+   - exclua os dois.
+2. O segredo dos códigos e o Turnstile (seção 11.3).
+3. O Resend (seção 11.2), com o DNS.
+4. **Por último, a chave pública:**
+   - **Variables and Secrets** → **Production** → **Add** → `NEXT_PUBLIC_TURNSTILE_SITE_KEY`, tipo *Text*, com a **Site Key** da seção 11.3, passo 4. Não cadastre em Preview: os links de prévia ficam sem a área do cliente.
+   - **Retry deployment**. Esta variável vale no build: o site é gerado de novo com o "Entrar" no cabeçalho.
+
+**Confira, de ponta a ponta, com um e-mail seu:**
+1. Peça cadastro em `/cadastro`. O código chega ao e-mail, e o aviso "Novo pedido de cadastro" chega ao e-mail da loja.
+2. Aprove no painel. O e-mail de aprovação chega.
+3. Entre em `/entrar` com o código. O cabeçalho mostra o nome da empresa, e Minha conta mostra os dados.
+4. Bloqueie no painel: Minha conta volta para Entrar. Desbloqueie.
+5. Exclua a conta em Minha conta.
+6. Rode o `npm run conferir`: tudo certo.
+
 ## 12. Incidente com dados de clientes
 
 Um incidente é qualquer acesso, perda ou vazamento dos dados dos clientes que não devia ter acontecido. Por exemplo: a senha do painel ou a conta da Cloudflare nas mãos de outra pessoa, ou um e-mail com os dados de um cliente mandado para outro.
````

````diff
diff --git a/docs/guia-do-painel.md b/docs/guia-do-painel.md
index a4e93de..af41000 100644
--- a/docs/guia-do-painel.md
+++ b/docs/guia-do-painel.md
@@ -131,7 +131,7 @@ As duas pedem confirmação e só funcionam sem rascunho pendente: publique ou d
 
 - **Linhas e categorias:** o texto de abertura e a foto de cada linha, a ordem e as categorias. Uma categoria só sai quando está vazia.
 - **Cores:** a paleta das grades. Uma cor em uso não sai: a tela mostra onde ela está. O nome **Sortidas** é reservado: o site já oferece as sortidas sozinho.
-- **Configurações:** o **WhatsApp que recebe os pedidos**, telefone, e-mail, endereço, redes sociais (Instagram e Facebook podem ficar vazios: o que estiver vazio não aparece), o slogan (no rodapé do site e na contracapa do PDF), os textos da página inicial e o produto em destaque.
+- **Configurações:** o **WhatsApp que recebe os pedidos**, telefone, e-mail, endereço, redes sociais (Instagram e Facebook podem ficar vazios: o que estiver vazio não aparece), o slogan (no rodapé do site e na contracapa do PDF), a razão social e o CNPJ da loja (na Política de Privacidade do site, como a empresa que cuida dos dados dos clientes), os textos da página inicial e o produto em destaque.
 
 ## 12. Se aparecer um conflito
 
````

````diff
diff --git a/README.md b/README.md
index 8b21411..4f6a811 100644
--- a/README.md
+++ b/README.md
@@ -64,7 +64,7 @@ Abra `http://127.0.0.1:4175/admin` e entre com essa senha. `PAINEL_CONTEUDO=scri
 | `npm run servir` | serve `out/` na porta 4173 |
 | `npm run painel:local` | painel e API locais, com GitHub de mentira, na porta 4175 (exige `PAINEL_SENHA`) |
 | `npm run gerar-hash-senha` | gera o `ADMIN_SENHA_HASH` a partir da senha do painel ([Operação](docs/operacao.md#5-trocar-a-senha-do-painel)) |
-| `npm run conferir -- <url>` | confere o site publicado, só lendo (cabeçalhos, páginas, navegação, versão, preços fora do site, PDF, API do painel e da tela Clientes): 14 conferências |
+| `npm run conferir -- <url>` | confere o site publicado, só lendo (cabeçalhos, páginas, navegação, versão, preços fora do site, PDF, API do painel, da tela Clientes e da área do cliente): 15 conferências |
 | `npm run guia:capturas` | refaz as imagens do guia do painel (depois de `npm run build:teste`) |
 | `npm run logos` | refaz os logos de `public/marca`, o ícone do site e o `favicon.ico` a partir do PDF do logo (`assets/marca/logo-pacce.pdf`) |
 | `npm run importar` | a importação do protótipo (fase 1; não roda de novo) |
````

```bash
npx vitest run scripts/conferir/conferir.test.ts scripts/documentos.test.ts
```

Esperado: `Test Files  2 passed (2)` e `Tests  49 passed (49)`.

- [ ] **Passo 4: os testes de ponta a ponta**

`e2e/area-do-cliente.spec.ts`:

````ts
import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

// O site estático com a área do cliente ligada (a chave de teste do Turnstile no build de teste), sem API: o que o visitante vê.

/** O acesso do cliente: na barra do computador, ou dentro do "Menu" no celular (que é aberto aqui). */
async function acesso(page: Page) {
  const menu = page.getByText('Menu', { exact: true });
  if (await menu.isVisible()) await menu.click();
  return page.getByRole('banner');
}

test('o visitante anônimo não faz nenhuma chamada à API, nem na página do produto nem no pedido', async ({ page }) => {
  const chamadas: string[] = [];
  page.on('request', (r) => {
    if (new URL(r.url()).pathname.startsWith('/api/')) chamadas.push(r.url());
  });
  for (const caminho of ['/', '/p/coleira-dupla-de-polipropileno', '/pedido']) {
    await page.goto(caminho);
    await expect((await acesso(page)).getByRole('link', { name: 'Entrar' }).filter({ visible: true })).toBeVisible();
  }
  expect(chamadas).toEqual([]);
});

test('"Entrar" leva a /entrar, voltando para a página de onde saiu', async ({ page }) => {
  await page.goto('/p/coleira-dupla-de-polipropileno');
  await (await acesso(page)).getByRole('link', { name: 'Entrar' }).filter({ visible: true }).click();
  await expect(page).toHaveURL(/\/entrar\?voltar=%2Fp%2Fcoleira-dupla-de-polipropileno$/);
  await expect(page.getByRole('heading', { name: 'Entrar', level: 1 })).toBeVisible();
});

for (const largura of [320, 360]) {
  test(`em ${largura} px, o cabeçalho cabe; o nome de quem entrou aparece no menu, que cabe na tela`, async ({ page }) => {
    await page.setViewportSize({ width: largura, height: 740 });
    await page.goto('/');
    const mede = () => page.evaluate(() => document.documentElement.scrollWidth);
    expect(await mede()).toBeLessThanOrEqual(largura);
    await page.evaluate(() => localStorage.setItem('pc-cliente-v1', JSON.stringify({ nome: 'Agropecuária Boa Vista do Sul Comércio de Rações' })));
    await page.reload();
    // A página já leu o sinal (o botão da conta, escondido no celular, está no HTML): o menu aberto antes disso fecharia.
    await expect(page.getByRole('banner').getByLabel(/^Conta de /)).toHaveCount(1);
    const banner = await acesso(page);
    await expect(banner.getByText('Agropecuária Boa Vista do Sul Comércio de Rações').filter({ visible: true })).toBeVisible();
    for (const alvo of [banner.getByRole('link', { name: 'Minha conta' }), banner.getByRole('button', { name: 'Sair' })].map((l) => l.filter({ visible: true }))) {
      const caixa = (await alvo.boundingBox())!;
      expect(caixa.height).toBeGreaterThanOrEqual(44);
      expect(caixa.x).toBeGreaterThanOrEqual(0);
      expect(caixa.x + caixa.width).toBeLessThanOrEqual(largura);
    }
    expect(await mede()).toBeLessThanOrEqual(largura);
  });
}

for (const caminho of ['/entrar', '/cadastro', '/privacidade']) {
  test(`${caminho}: sem violações do axe, e fora dos buscadores quando é página pessoal`, async ({ page }) => {
    await page.goto(caminho);
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
    const robots = page.locator('meta[name="robots"]');
    if (caminho === '/privacidade') await expect(robots).toHaveCount(0);
    else await expect(robots).toHaveAttribute('content', /noindex/);
  });
}

test('o rodapé leva à Política de Privacidade', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('contentinfo').getByRole('link', { name: 'Política de privacidade' }).click();
  await expect(page.getByRole('heading', { name: 'Política de privacidade', level: 1 })).toBeVisible();
});
````

`e2e/painel/area-do-cliente.spec.ts`:

````ts
import AxeBuilder from '@axe-core/playwright';
import { expect, test, type APIRequestContext, type Page } from '@playwright/test';
import { entrarNoPainel, ipDeTeste } from './telas/apoio-telas';

// O site e a API no servidor do painel (o das telas tem a tela Clientes, que conta os pedidos pendentes), com o banco, o Resend e o
// Turnstile de mentira (o build de teste liga a área do cliente).
test.use({ extraHTTPHeaders: ipDeTeste(51) });
test.describe.configure({ mode: 'serial' });

const EMAIL = 'compras@ponta-a-ponta-cliente.test';
const DADOS: Record<string, string> = {
  'Razão social': 'Agropecuária Ponta a Ponta Ltda',
  'Nome fantasia (opcional)': 'Ponta Agro',
  CNPJ: '11.222.333/0001-81',
  Contato: 'Maria Souza',
  'E-mail': EMAIL,
  CEP: '89665-000',
  Rua: 'Rua Fortunato Melotto',
  Número: '297',
  Bairro: 'Centro',
  Cidade: 'Capinzal',
};

type EmailNaCaixa = { to: string[]; subject: string; text: string };

/** O número do último e-mail com código mandado para o endereço (o servidor manda o de entrar depois da resposta). */
async function ultimoCodigo(request: APIRequestContext, email: string): Promise<string> {
  let codigo: string | undefined;
  await expect
    .poll(async () => {
      const caixa = (await (await request.get('/__teste/emails')).json()) as EmailNaCaixa[];
      codigo = caixa.filter((e) => e.to[0] === email && /\d{3} \d{3}$/.test(e.subject)).at(-1)?.subject.slice(-7).replace(' ', '');
      return codigo;
    })
    .toBeTruthy();
  return codigo!;
}

async function semViolacoes(page: Page) {
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
}

async function entrarNoSite(page: Page, request: APIRequestContext) {
  const caixaAntes = ((await (await request.get('/__teste/emails')).json()) as EmailNaCaixa[]).length;
  await page.goto('/entrar');
  await page.getByLabel('E-mail').fill(EMAIL);
  await page.getByRole('button', { name: 'Enviar código' }).click();
  await expect(page.getByRole('heading', { name: 'Digite o código' })).toBeVisible();
  await expect.poll(async () => ((await (await request.get('/__teste/emails')).json()) as EmailNaCaixa[]).length).toBeGreaterThan(caixaAntes);
  await page.getByLabel('Código de 6 números').fill(await ultimoCodigo(request, EMAIL));
  await page.getByRole('button', { name: 'Entrar' }).click();
  await expect(page).toHaveURL(/\/conta$/);
}

test('pedir cadastro: o formulário, a Política e o código no e-mail; o pedido chega à loja', async ({ page, request }) => {
  await page.goto('/cadastro');
  await semViolacoes(page);
  for (const [rotulo, valor] of Object.entries(DADOS)) await page.getByRole('main').getByLabel(rotulo, { exact: true }).fill(valor);
  await page.getByLabel('UF').selectOption('SC');
  await page.getByRole('checkbox').check();
  await page.getByRole('button', { name: 'Enviar pedido de cadastro' }).click();
  await expect(page.getByRole('heading', { name: 'Confirme o e-mail' })).toBeVisible();
  await page.getByLabel('Código de 6 números').fill(await ultimoCodigo(request, EMAIL));
  await page.getByRole('button', { name: 'Confirmar pedido' }).click();
  await expect(page.getByRole('main').getByRole('status')).toHaveText('Recebemos seu pedido de cadastro. A loja vai analisar e você recebe um e-mail quando ele for aprovado.');
  await expect
    .poll(async () => ((await (await request.get('/__teste/emails')).json()) as EmailNaCaixa[]).some((e) => e.subject === 'Novo pedido de cadastro: Agropecuária Ponta a Ponta Ltda'))
    .toBe(true);
});

test('a loja aprova no painel; o cliente entra com o código e vê Minha conta, com o nome no cabeçalho', async ({ page, request }) => {
  await entrarNoPainel(page, '/admin/clientes');
  await page.getByRole('article', { name: 'Agropecuária Ponta a Ponta Ltda' }).getByRole('button', { name: 'Aprovar como Lojista' }).click();
  await expect(page.getByText(/^Agropecuária Ponta a Ponta Ltda aprovado como Lojista\./)).toBeVisible();

  await entrarNoSite(page, request);
  await expect(page.getByRole('heading', { name: 'Dados da empresa' })).toBeVisible();
  await expect(page.getByRole('banner').getByLabel('Conta de Ponta Agro')).toBeVisible();
  await expect(page.getByRole('main').getByLabel('E-mail')).toHaveValue(EMAIL);
  await semViolacoes(page);

  await page.getByRole('main').getByLabel('Contato').fill('Ana Lima');
  await page.getByRole('button', { name: 'Salvar alterações' }).click();
  await expect(page.getByText('Dados salvos.')).toBeVisible();
});

test('bloquear no painel derruba a sessão: Minha conta leva para Entrar', async ({ page, request }) => {
  await entrarNoSite(page, request);
  await entrarNoPainel(page, '/admin/clientes');
  await page.getByRole('region', { name: /Clientes cadastrados/ }).getByRole('button', { name: /Agropecuária Ponta a Ponta Ltda/ }).click();
  await page.getByRole('button', { name: 'Bloquear acesso' }).click();
  await expect(page.getByText(/bloqueado: não entra mais no site/)).toBeVisible();
  await page.goto('/conta');
  await expect(page).toHaveURL(/\/entrar\?voltar=%2Fconta$/);
  await expect(page.getByRole('banner').getByRole('link', { name: 'Entrar' })).toBeVisible();

  await entrarNoPainel(page, '/admin/clientes');
  await page.getByRole('region', { name: /Clientes cadastrados/ }).getByRole('button', { name: /Agropecuária Ponta a Ponta Ltda/ }).click();
  await page.getByRole('button', { name: 'Desbloquear acesso' }).click();
  await expect(page.getByText(/desbloqueado\.$/)).toBeVisible();
});

test('excluir a própria conta apaga tudo e volta para o início, sem a conta no cabeçalho', async ({ page, request }) => {
  await entrarNoSite(page, request);
  await page.getByRole('button', { name: 'Excluir minha conta…' }).click();
  await page.getByRole('dialog', { name: 'Excluir a sua conta?' }).getByRole('button', { name: 'Excluir minha conta' }).click();
  await expect(page).toHaveURL(/\/$/);
  await expect(page.getByRole('banner').getByRole('link', { name: 'Entrar' })).toBeVisible();
  await entrarNoPainel(page, '/admin/clientes');
  await expect(page.getByRole('region', { name: /Clientes cadastrados/ }).getByRole('button', { name: /Agropecuária Ponta a Ponta Ltda/ })).toHaveCount(0);
});
````

````diff
diff --git a/e2e/celular.spec.ts b/e2e/celular.spec.ts
index 24f898e..11da007 100644
--- a/e2e/celular.spec.ts
+++ b/e2e/celular.spec.ts
@@ -40,7 +40,7 @@ test.describe('celular', () => {
 
   test('o menu "Linhas" fecha depois de navegar para uma linha', async ({ page }) => {
     await page.goto('/');
-    await page.getByText('Linhas', { exact: true }).click();
+    await page.getByText('Menu', { exact: true }).click();
     await page.getByRole('navigation', { name: 'Linhas de produtos (menu)' }).getByRole('link', { name: '02 Pet' }).click();
     await expect(page).toHaveURL(/\/linha\/pet$/);
     await expect(page.locator('header details')).not.toHaveAttribute('open', /.*/);
````

````diff
diff --git a/e2e/vitrine.spec.ts b/e2e/vitrine.spec.ts
index 359af9a..b721f71 100644
--- a/e2e/vitrine.spec.ts
+++ b/e2e/vitrine.spec.ts
@@ -65,7 +65,7 @@ test.describe('início', () => {
   test('no celular, o menu "Linhas" abre e leva para a linha', async ({ page, isMobile }) => {
     test.skip(!isMobile, 'menu do celular');
     await page.goto('/');
-    await page.getByText('Linhas', { exact: true }).click();
+    await page.getByText('Menu', { exact: true }).click();
     await page.getByRole('navigation', { name: 'Linhas de produtos (menu)' }).getByRole('link', { name: '01 Profissional' }).click();
     await expect(page).toHaveURL(/\/linha\/profissional$/);
   });
````

```bash
npx tsc --noEmit
npm run build:teste
npx playwright test --workers=4 e2e/area-do-cliente.spec.ts e2e/painel/area-do-cliente.spec.ts e2e/celular.spec.ts e2e/vitrine.spec.ts
```

Esperado:
- `tsc` sem saída;
- o build lista as rotas `/cadastro`, `/conta`, `/entrar` e `/privacidade`;
- nenhum teste falha.

- [ ] **Passo 5: a suíte inteira e o e2e inteiro**

```bash
npx tsc --noEmit
npx vitest run
npx playwright test --workers=4
```

Esperado:
- `tsc` sem saída;
- `Test Files  193 passed (193)` e `Tests  1815 passed (1815)`;
- `160 passed` e `41 skipped`.

- [ ] **Passo 6: confira com os olhos** (o que nenhum teste vê)
  - Sirva o `out/` (`npx tsx scripts/servir-estatico.ts out 4178`) e abra `/entrar`, `/cadastro` e `/privacidade` em 320 px e no computador.
  - Abra o "Menu" do celular com um nome comprido no sinal (`localStorage` `pc-cliente-v1`). O nome tem de aparecer com reticências, sem passar da tela.
  - Ao terminar, pare o servidor. No PowerShell, procure o `node` com `4178` na linha de comando.

- [ ] **Passo 7: commit**

```bash
git add README.md docs e2e scripts
git commit -m "feat: a área do cliente de ponta a ponta no e2e, o passo a passo para ligá-la (segredo dos códigos, Turnstile e a ordem) e a 15ª conferência do site no ar"
```

---

### Task 10: revisão, OK do João, merge e conferência no ar

- [ ] **Passo 1: revisão independente da branch inteira.**
  - Peça uma revisão (`superpowers:requesting-code-review`) no modelo mais capaz, com o "Foco da revisão" deste plano e as §7.12 e §7.13 da spec.
  - Corrija o que ela achar, os menores também, cada um com um teste que falha antes e passa depois.
  - Rode de novo a suíte inteira e o e2e inteiro.

- [ ] **Passo 2: peça o OK do João,** em poucas linhas:
  - o que entra: as páginas da área do cliente, desligadas até a chave do Turnstile; a Política de Privacidade no rodapé; e a razão social e o CNPJ em Configurações;
  - o que não muda: o resto do site;
  - o que a revisão achou e o que foi corrigido.

  Sem o OK, pare aqui.

- [ ] **Passo 3: merge e push**

```bash
git switch main
git pull --ff-only
git merge --ff-only fase-8b2-entrar-e-cadastro
git push
```

- [ ] **Passo 4: confira o site no ar** (espere o build da Cloudflare, de 3 a 5 minutos)

```bash
curl -s https://catalogo-3yn.pages.dev/versao.json
NODE_OPTIONS=--use-system-ca npm run conferir -- https://catalogo-3yn.pages.dev
curl -s -o /dev/null -w "%{http_code}\n" https://catalogo-3yn.pages.dev/privacidade
```

Esperado:
- o commit do merge no `versao.json`;
- "15 de 15 conferências passaram.", com a 15ª dizendo "no ar, ainda sem o banco", porque o D1 não foi criado;
- `200` para `/privacidade`.

Abra a página inicial e confira que não há "Entrar" no cabeçalho.

- [ ] **Passo 5: peça ao João duas coisas no painel, sem pressa:**
  - preencher a razão social e o CNPJ da loja em **Configurações** e publicar, para a Política mostrar a empresa certa;
  - quando quiser, seguir a seção 11.3 de `docs/operacao.md` (o segredo dos códigos e o Turnstile, que não dependem do DNS).

  O agente guia uma etapa por vez e nunca vê os valores. O resto da 11.4 (o Resend e a chave pública) fica para quando o DNS puder ser mexido, de preferência junto com a 8b3.

- [ ] **Passo 6: atualize a memória do projeto** com:
  - o estado (8b2 no ar e desligada);
  - os números;
  - as lições;
  - a próxima fase: o plano da 8b3, os preços para o cliente, numa sessão nova.
