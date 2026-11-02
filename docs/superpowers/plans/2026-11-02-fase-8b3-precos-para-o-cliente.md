# Fase 8b3: preços para o cliente (Plano de implementação)

> **Para agentes:** SUB-SKILL OBRIGATÓRIA: use superpowers:subagent-driven-development (recomendado) ou superpowers:executing-plans para implementar este plano tarefa por tarefa. Os passos usam caixas (`- [ ]`) para acompanhar.

**Objetivo:** o cliente que entrou passa a ver o preço da categoria dele:
- **Na página do produto:** o preço de cada tamanho, o valor das linhas e o total em reais na barra fixa, com "sob consulta" onde a loja não pôs preço.
- **No pedido:** "15 × R$ 9,60 = R$ 144,00" em cada linha, o subtotal de cada produto, o total geral e "Dados da sua conta".
- **Na mensagem do WhatsApp:** os dados da conta e os valores, sem nunca dizer a categoria.
- **Na rota nova** `GET /api/cliente/precos`, que devolve só os centavos da categoria do cliente.

A área do cliente continua **desligada no ar** até o último passo da seção 11.4 de `docs/operacao.md`: sem a chave pública do Turnstile no build não há "Entrar", não há sinal de quem entrou, e a página nunca chama a rota dos preços. No fim, este plano guia o João a ligar a área e a fazer a conferência com e-mails reais (seções 11.4 e 11.5).

**Arquitetura:**
- **Preços nas Functions:** `Dependencias.precos` vem de `content/precos.json`, importado direto (o deploy empacota o JSON no Worker, conferido com `wrangler pages functions build`). A rota responde `{ produto: { valor ou "_": centavos } }` só com a categoria da sessão.
- **No navegador:** os preços e os dados da conta ficam só na memória da página (`area-na-memoria`), nunca no `localStorage`. Quem não entrou é "anônimo" e a página não faz nenhuma chamada à API.
- **As contas** são funções puras em centavos inteiros (`src/lib/pedido/valores.ts`): servem à página do produto, ao pedido, à mensagem e, na 8c, ao servidor.
- **Telas:** a grade (planilha, sanfona, lista, sem eixos e barra fixa) e o pedido ganham os valores quando há preços na memória; sem eles, ficam exatamente como hoje.
- **Tudo funciona com D1, Resend e Turnstile de mentira** nos testes e no servidor local dos ponta a ponta.

**Tecnologias:**
- Next.js 16 (export estático), React 19 e Tailwind 4;
- Vitest 5 com Testing Library, e Playwright 1.63 com axe;
- `node:sqlite`, do Node 24, só nos testes e no painel local.

Nada é instalado.

**Spec:** [docs/superpowers/specs/2026-10-22-fase-8-area-do-cliente-design.md](../specs/2026-10-22-fase-8-area-do-cliente-design.md):
- §3 (anti-metas), §6.1 (o formato do `precos.json`), §6.6 (nada vaza), §7.1 (preços nas Functions), §7.7 (o site para quem está logado) e §7.11 (a conferência no ar);
- §7.12 e §7.13: as decisões já tomadas na 8b1 e na 8b2;
- **§7.14:** os detalhes decididos neste plano, conferidos num protótipo.

O João aprovou a spec em 22/10/2026 e pediu o mínimo de intervenção.

## Restrições globais

- **Idioma e estilo:** textos de tela, comentários, nomes, testes e commits em português do Brasil, no estilo do código vizinho.
- **Nenhuma dependência nova:** `package.json` e `package-lock.json` não mudam.
  - As Functions não carregam pacotes de fora, nem o zod: `src/lib/api/independencia.test.ts` confere isso.
  - O D1 de mentira avisa "ExperimentalWarning: SQLite…" nos testes: é esperado.
- **A área do cliente continua desligada no ar.** Nada nesta fase liga o "Entrar": o que liga é a variável `NEXT_PUBLIC_TURNSTILE_SITE_KEY` no build da Cloudflare, o último passo da seção 11.4, que é do João. O build de teste (`npm run build:teste`) liga a área com a chave de mentira `teste-local`.
- **A guarda `src/lib/precos/isolamento.test.ts` continua valendo:** nenhum código do site (`src/componentes/`, `src/lib/pedido/`, `src/lib/clientes/`, `src/app/`) importa `lib/precos/` nem abre `precos.json`. Por isso a formatação em reais do site é a `reaisComSimbolo` (`src/lib/texto/reais.ts`), e um teste a amarra à do painel. Só `scripts/painel/servidor.ts` entra na lista de quem pode ler o arquivo, porque faz o papel das Functions.
- **`content/` não muda.** A cópia fixa dos testes (`scripts/fixtures/conteudo-inicial/precos.json`) já tem os preços que os testes ponta a ponta usam.
- **Nenhuma resposta do cliente diz a categoria.** Nem a rota dos preços, nem a mensagem do WhatsApp, nem a tela.
- **Barra invertida:** arquivo com regex ou `\n` se edita com a ferramenta de edição de arquivos, nunca com `sed` ou `node -e` no Bash, porque as barras se perdem (nos ponta a ponta, uma regex `/R\$|sob consulta/` virou `/R$|…/` e passava à toa). Os blocos `diff` deste plano entram com `git apply`. No Bash, nunca rode `python` sem arquivo: ele trava.
- **Tipos:** rode `npx tsc --noEmit` ao fim de toda tarefa, e de novo depois de editar um e2e (o `next build` confere os tipos de `e2e/`).
- **A suíte inteira ao fim de toda tarefa** (`npx vitest run`), não só as pastas que ela mexeu. No protótipo, a guarda de isolamento só apareceu rodando tudo: o servidor local lia `precos.json` e as pastas da tarefa passavam.
- **Testes e carga da máquina:**
  - Não rode duas suítes ao mesmo tempo.
  - Os e2e rodam sempre com `--workers=4`.
  - Se um teste falhar por tempo, com `ERR_ABORTED` ou com `net::ERR_NETWORK_IO_SUSPENDED`, rode o arquivo dele de novo, sozinho. No protótipo, dois testes de `e2e/area-do-cliente.spec.ts` estouraram os 30 s com a máquina ocupada e passaram sozinhos.
  - O e-mail de uma conta de teste só pode pedir **5 códigos por hora** (spec §7.6): por isso os e2e de preços cadastram clientes novos pelo painel, cada um com o seu e-mail.
- **O `npm run conferir`** passa de 15 para **16 conferências** (Task 7), e a 16ª também passa com a área desligada.
- **Merge na `main` e `git push` só com o OK do João:** o push publica o site.
- **O agente nunca cria conta, banco, chave nem segredo,** e nunca recebe senha, chave ou código. O banco, os segredos, o Turnstile e o Resend o João cria com a seção 11 de `docs/operacao.md`.

## Foco da revisão

1. **Nenhum preço alcançável sem sessão.** A rota responde 401 sem cookie com a forma de um token, antes de abrir o banco, com `Cache-Control: private, no-store`; a resposta não traz o nome nem o id da categoria; nada do site público (HTML, JS, JSON, PDF) leva preço; o navegador não guarda preço. São os testes de `precos-do-cliente.test.ts` (Task 1), `area-na-memoria.test.ts` (Task 2), `sem-preco-no-navegador.test.ts`, `conferir.test.ts` e `e2e/precos-fora-do-site.spec.ts` (Task 7).
2. **O visitante anônimo e a área desligada.** Sem o sinal de quem entrou, nenhuma chamada à API, nenhuma coluna de preço, nenhum "R$" nem "sob consulta". São os testes "quem não entrou é anônimo…" (Task 2), "o visitante anônimo não vê preço nenhum…" (Tasks 5 e 8) e "o visitante anônimo não faz nenhuma chamada à API" (8b2, que continua verde).
3. **As contas e o "sob consulta".** Um preço por valor do eixo principal de texto; sem eixos ou com o principal de cor, a chave única `_`; as Sortidas usam o preço da linha; o total é a soma dos itens com preço, mais "+ itens sob consulta" quando falta algum. São os testes de `valores.test.ts` (Task 3), da mensagem (Task 4) e da página (Tasks 5 e 6).
4. **O clique do WhatsApp continua síncrono.** Os preços e a conta já estão na memória quando a pessoa toca em enviar; a mensagem longa continua sendo copiada e o WhatsApp aberto sem texto; os dados digitados sem login não se misturam com os da conta. São os testes de `EnvioPedido.test.tsx` e `PaginaPedido.test.tsx` (Task 6).
5. **Trocar de situação com a página aberta.** Sair, um 401 (a loja bloqueou) e uma resposta que chega depois de sair não deixam preço nem dado de uma pessoa para a próxima; mudar a categoria vale na próxima carga do pedido. São os testes de `area-na-memoria.test.ts` e o ponta a ponta do Atacado (Tasks 2 e 8).
6. **O celular.** Em 390 e 320 px, nem a página do produto nem o pedido passam da tela, com a barra de total e o "R$ … + itens sob consulta" mais longos. É o ponta a ponta do Lojista (Task 8).

---

## Antes de começar

- [ ] Atualize a `main`, confira o que entrou desde o plano e crie a branch:

```bash
cd "C:/APPs/PACCE COLEIRAS/catalogo"
git switch main
git fetch
git pull --ff-only
git log --oneline d0fc3d1..HEAD
git switch -c fase-8b3-precos-para-o-cliente
```

Esperado: depois de `d0fc3d1` (o plano foi conferido sobre ele), só o commit deste plano e, talvez, commits "Painel: …". Se aparecer outro commit de código, leia o que ele muda antes de seguir: os `diff` deste plano podem não entrar.

- [ ] Rode o ponto de partida:

```bash
npx tsc --noEmit
npx vitest run
```

Esperado: `tsc` sem saída; `Test Files  194 passed (194)` e `Tests  1832 passed (1832)`.

---

### Task 1: a rota `GET /api/cliente/precos`

A Function nova devolve os preços da categoria do cliente da sessão, e só eles:
- **O formato:** `{ <id do produto>: { <id do valor do eixo principal, ou "_">: centavos } }`. O item sem preço na categoria fica de fora, e produto sem nenhum preço também.
- **Sem sessão é 401 antes de tocar o banco:** se o pedido não traz um cookie com a forma de um token, a rota nem abre o D1. O visitante anônimo nunca gasta uma consulta, e a conferência do site no ar (Task 7) passa mesmo com o banco desligado.
- **Com sessão:** `exigirSessaoDoCliente` consulta o banco a cada chamada. Bloquear ou excluir o cliente derruba a sessão na hora, e mudar a categoria vale na chamada seguinte.
- **A resposta** vem com `Cache-Control: private, no-store` e nunca diz o nome nem o id da categoria.
- **De onde vêm os preços:** `Dependencias.precos`, lido de `content/precos.json` importado direto, como o `config.json`. O servidor local dos ponta a ponta e os testes passam os deles.

**Arquivos:**
- Criar: `functions/api/cliente/precos.ts`, `src/lib/api/precos-do-cliente.ts`
- Modificar: `src/lib/api/ambiente.ts`, `src/lib/api/cliente.ts`, `src/lib/api/roteador.ts`, `src/lib/api/tipos.ts`, `src/lib/api/teste-api.ts`, `src/lib/api/teste-cliente.ts`, `scripts/painel/servidor.ts`
- Testes: criar `src/lib/api/precos-do-cliente.test.ts`; modificar `src/lib/api/roteador.test.ts`, `src/lib/api/independencia.test.ts`, `scripts/painel/servidor.test.ts`, `src/lib/precos/isolamento.test.ts`

**Interfaces:**
- Consome (8b2): `bancoDoCliente`, `exigirSessaoDoCliente`, `semSessaoDoCliente`, `tokenDoCookie`, `respostaJson`, `comTratamento`, `criarAmbienteDoCliente`, `mudarSituacao`, `CATEGORIAS_DE_PRECO`.
- Produz:
  - `TabelaDePrecos` e `Dependencias.precos` (`ambiente.ts`);
  - `PrecosDoCliente` (`tipos.ts`);
  - `precosDaCategoria(tabela, categoria)` (`precos-do-cliente.ts`);
  - `manipularPrecos` (`cliente.ts`) e `ROTAS['cliente/precos']`;
  - `PRECOS_DE_TESTE` (`teste-api.ts`) e o terceiro parâmetro de `cadastrar(situacao, dados, categoria)` (`teste-cliente.ts`).

- [ ] **Passo 1: escreva os testes**

Crie `src/lib/api/precos-do-cliente.test.ts`:

````ts
import { describe, expect, it } from 'vitest';
import { outroCliente } from '../clientes/teste-clientes';
import { mudarSituacao } from './clientes-no-banco';
import { precosDaCategoria } from './precos-do-cliente';
import { PRECOS_DE_TESTE } from './teste-api';
import { criarAmbienteDoCliente } from './teste-cliente';

const EMAIL = 'compras@boavista.com.br';

describe('precosDaCategoria', () => {
  it('devolve só os centavos da categoria, sem o nome dela, e some o item e o produto que não têm preço nela', () => {
    expect(precosDaCategoria(PRECOS_DE_TESTE, 'lojista')).toEqual({
      'coleira-teste': { 'n-02': 780, 'n-03': 820 },
      'cinto-teste': { _: 8900 },
    });
    expect(precosDaCategoria(PRECOS_DE_TESTE, 'atacado')).toEqual({ 'coleira-teste': { 'n-02': 690 }, 'cinto-teste': { _: 7900 } });
    expect(precosDaCategoria({ 'so-lojista': { _: { lojista: 100 } } }, 'atacado')).toEqual({});
  });

  it('não confia no arquivo: valor que não é inteiro maior que zero, categoria estranha e forma errada são ignorados', () => {
    const sujo = {
      a: { x: { lojista: 0, atacado: 50 }, y: { lojista: -3 }, z: { lojista: 1.5 }, w: { lojista: '9' }, v: null, u: { lojista: 100 } },
      b: null,
      c: 'texto',
    };
    expect(precosDaCategoria(sujo, 'lojista')).toEqual({ a: { u: 100 } });
    expect(precosDaCategoria(sujo, 'atacado')).toEqual({ a: { x: 50 } });
    expect(precosDaCategoria(null, 'lojista')).toEqual({});
    expect(precosDaCategoria([1, 2], 'lojista')).toEqual({});
  });
});

describe('GET /api/cliente/precos', () => {
  it('sem cookie, ou com um cookie que não é de sessão, é 401 e nem toca o banco (nem com o banco desligado)', async () => {
    const amb = await criarAmbienteDoCliente({ DB: undefined });
    const sem = await amb.chamar('precos');
    expect([sem.status, sem.corpo.erro]).toEqual([401, 'nao-autenticado']);
    const forma = `pc_cliente=${'a'.repeat(43)}`;
    const comBanco = await criarAmbienteDoCliente();
    const falso = await comBanco.chamar('precos', undefined, { cookie: forma });
    expect([falso.status, falso.corpo.erro]).toEqual([401, 'nao-autenticado']);
    // O cookie do painel não abre os preços do cliente.
    const doPainel = await comBanco.chamar('precos', undefined, { cookie: await comBanco.cookieAberto() });
    expect(doPainel.status).toBe(401);
  });

  it('o Lojista recebe os preços de Lojista, e a resposta não diz a categoria nem guarda cópia no cache', async () => {
    const amb = await criarAmbienteDoCliente();
    await amb.cadastrar();
    await amb.entrarComo(EMAIL);
    const r = await amb.chamar('precos');
    expect([r.status, r.corpo]).toEqual([200, { 'coleira-teste': { 'n-02': 780, 'n-03': 820 }, 'cinto-teste': { _: 8900 } }]);
    expect(r.cabecalhos.get('cache-control')).toBe('private, no-store');
    expect(JSON.stringify(r.corpo)).not.toMatch(/lojista|atacado|categoria/i);
  });

  it('o Atacado recebe os de Atacado, e mudar a categoria vale na próxima carga', async () => {
    const amb = await criarAmbienteDoCliente();
    const cliente = await amb.cadastrar('ativo', outroCliente({ email: EMAIL }), 'atacado');
    await amb.entrarComo(EMAIL);
    expect((await amb.chamar('precos')).corpo).toEqual({ 'coleira-teste': { 'n-02': 690 }, 'cinto-teste': { _: 7900 } });
    await amb.banco.prepare('UPDATE clientes SET categoria = ? WHERE id = ?').bind('lojista', cliente.id).run();
    expect((await amb.chamar('precos')).corpo).toEqual({ 'coleira-teste': { 'n-02': 780, 'n-03': 820 }, 'cinto-teste': { _: 8900 } });
  });

  it('bloquear o cliente derruba a sessão: os preços voltam a ser 401', async () => {
    const amb = await criarAmbienteDoCliente();
    const cliente = await amb.cadastrar();
    await amb.entrarComo(EMAIL);
    expect((await amb.chamar('precos')).status).toBe(200);
    await mudarSituacao(amb.banco, cliente.id, 'ativo', 'bloqueado', null, amb.deps.agora());
    const r = await amb.chamar('precos');
    expect([r.status, r.corpo.erro]).toEqual([401, 'nao-autenticado']);
  });

  it('sem preços publicados, a resposta é um objeto vazio (tudo "sob consulta")', async () => {
    const amb = await criarAmbienteDoCliente();
    amb.deps.precos = {};
    await amb.cadastrar();
    await amb.entrarComo(EMAIL);
    expect((await amb.chamar('precos')).corpo).toEqual({});
  });

  it('só aceita GET', async () => {
    const amb = await criarAmbienteDoCliente();
    await amb.cadastrar();
    await amb.entrarComo(EMAIL);
    const r = await amb.chamar('precos', {});
    expect([r.status, r.cabecalhos.get('allow')]).toEqual([405, 'GET']);
  });
});
````

Nos testes que já existem:
- `roteador.test.ts` ganha a rota nova na tabela de métodos;
- `independencia.test.ts` passa de 20 para 21 Functions;
- `servidor.test.ts` confere que o servidor local entrega os preços do arquivo (e `{}` sem ele);
- `isolamento.test.ts` põe `scripts/painel/servidor.ts` na lista de quem pode ler os preços: ele faz o papel das Functions.

Aplique com `git apply`:

````diff
diff --git a/src/lib/api/roteador.test.ts b/src/lib/api/roteador.test.ts
index 9f0eefe..4f28e03 100644
--- a/src/lib/api/roteador.test.ts
+++ b/src/lib/api/roteador.test.ts
@@ -29,6 +29,7 @@ describe('roteador da API', () => {
       'cliente/cadastro': 'POST',
       'cliente/conta': 'GET',
       'cliente/dados': 'POST',
+      'cliente/precos': 'GET',
       'cliente/excluir': 'POST',
     });
   });
````

````diff
diff --git a/src/lib/api/independencia.test.ts b/src/lib/api/independencia.test.ts
index 77609d1..57a19e2 100644
--- a/src/lib/api/independencia.test.ts
+++ b/src/lib/api/independencia.test.ts
@@ -34,8 +34,8 @@ const funcoes = (fs.readdirSync(path.join(raiz, 'functions', 'api'), { recursive
   .map((f) => path.join(raiz, 'functions', 'api', f));
 
 describe('a API roda nos Workers, sem Node', () => {
-  it('há 20 Pages Functions para conferir (7 do painel, 6 da tela Clientes e 7 do cliente no site)', () => {
-    expect(funcoes).toHaveLength(20);
+  it('há 21 Pages Functions para conferir (7 do painel, 6 da tela Clientes e 8 do cliente no site)', () => {
+    expect(funcoes).toHaveLength(21);
   });
 
   it.each(funcoes.map((f) => [path.basename(f), f]))('%s: nada do que ela carrega usa Node nem pacotes de fora', (_nome, entrada) => {
````

````diff
diff --git a/scripts/painel/servidor.test.ts b/scripts/painel/servidor.test.ts
index 1bd08dc..849a5d4 100644
--- a/scripts/painel/servidor.test.ts
+++ b/scripts/painel/servidor.test.ts
@@ -176,6 +176,30 @@ describe('servidor local do painel', () => {
     expect(entrada.headers.getSetCookie()[0]).toMatch(/^pc_cliente=/);
   });
 
+  it('os preços do cliente são os do content/precos.json de quando o servidor subiu, e sem o arquivo a resposta é vazia', async () => {
+    const precos = JSON.stringify({ precos: { 'coleira-teste': { 'n-02': { lojista: 780, atacado: 690 } } } });
+    for (const [arquivos, esperado] of [
+      [{ ...arquivosDeConteudo(conteudoExemplo()), 'content/precos.json': precos }, { 'coleira-teste': { 'n-02': 780 } }],
+      [arquivosDeConteudo(conteudoExemplo()), {}],
+    ] as const) {
+      const { url, chamar, entrar } = await subir({ rotasDeTeste: true, arquivos });
+      const cookie = await entrar();
+      await chamar('/api/clientes/salvar', { method: 'POST', cookie, body: JSON.stringify({ dados: CLIENTE_VALIDO, categoria: 'lojista' }) });
+      await chamar('/api/cliente/codigo', { method: 'POST', body: JSON.stringify({ email: 'compras@boavista.com.br', finalidade: 'entrar', turnstile: TOKEN_DO_TURNSTILE_DE_TESTE }) });
+      let codigo: string | undefined;
+      for (let i = 0; i < 50 && !codigo; i++) {
+        const caixa = (await (await fetch(`${url}/__teste/emails`)).json()) as { subject: string }[];
+        codigo = caixa.find((e) => e.subject.startsWith('Seu código de acesso'))?.subject.slice(-7).replace(' ', '');
+        if (!codigo) await new Promise((resolver) => setTimeout(resolver, 20));
+      }
+      const entrada = await chamar('/api/cliente/entrar', { method: 'POST', body: JSON.stringify({ email: 'compras@boavista.com.br', codigo }) });
+      const resposta = await chamar('/api/cliente/precos', { cookie: entrada.headers.getSetCookie()[0].split(';')[0] });
+      expect([resposta.status, await resposta.json()]).toEqual([200, esperado]);
+      await servidor?.fechar();
+      servidor = null;
+    }
+  });
+
   it('a caixa de saída e o pedido pendente de teste ficam desligados por padrão', async () => {
     const { url } = await subir();
     expect((await fetch(`${url}/__teste/emails`)).status).toBe(404);
````

````diff
diff --git a/src/lib/precos/isolamento.test.ts b/src/lib/precos/isolamento.test.ts
index d0cd4cb..190966a 100644
--- a/src/lib/precos/isolamento.test.ts
+++ b/src/lib/precos/isolamento.test.ts
@@ -17,6 +17,8 @@ const PODEM_LER = [
   'scripts/conferir/conferir.ts',
   // Monta uma planilha de exemplo para a captura do guia do painel (fora do build do site).
   'scripts/guia/capturar.ts',
+  // O servidor local dos testes ponta a ponta faz o papel das Functions: entrega a elas os preços do `content/precos.json`.
+  'scripts/painel/servidor.ts',
 ];
 
 function codigo(pasta: string): string[] {
````

- [ ] **Passo 2: rode e veja falhar**

```bash
npx vitest run src/lib/api/precos-do-cliente.test.ts src/lib/api/roteador.test.ts src/lib/api/independencia.test.ts scripts/painel/servidor.test.ts src/lib/precos/isolamento.test.ts
```

Esperado: `Test Files  4 failed | 1 passed (5)` e `Tests  3 failed | 62 passed (65)`. O `precos-do-cliente.test.ts` falha por inteiro (`Cannot find module './precos-do-cliente'`), e os outros três falham no teste novo de cada um.

- [ ] **Passo 3: implemente**

Crie `src/lib/api/precos-do-cliente.ts`:

````ts
import { CATEGORIAS_DE_PRECO, type CategoriaDePreco } from '../precos/categorias';
import type { PrecosDoCliente } from './tipos';

const ehObjeto = (valor: unknown): valor is Record<string, unknown> => typeof valor === 'object' && valor !== null && !Array.isArray(valor);

/**
 * Os preços de uma categoria, no formato que o cliente recebe (spec da fase 8, §7.1 e §7.7): `{ produtoId: { valorId: centavos } }`,
 * só com os itens que têm preço nela, e sem o nome da categoria. A tabela é o `precos` do `content/precos.json`, que o build já
 * validou; aqui ela é lida com desconfiança mesmo assim (sem zod: as Functions não carregam pacotes de fora).
 */
export function precosDaCategoria(tabela: unknown, categoria: CategoriaDePreco): PrecosDoCliente {
  if (!(CATEGORIAS_DE_PRECO as readonly string[]).includes(categoria) || !ehObjeto(tabela)) return {};
  const resposta: PrecosDoCliente = {};
  for (const [produtoId, itens] of Object.entries(tabela)) {
    if (!ehObjeto(itens)) continue;
    const doProduto = Object.fromEntries(
      Object.entries(itens).flatMap(([chave, precos]) => {
        const centavos = ehObjeto(precos) ? precos[categoria] : undefined;
        return typeof centavos === 'number' && Number.isInteger(centavos) && centavos > 0 ? [[chave, centavos]] : [];
      }),
    );
    if (Object.keys(doProduto).length > 0) resposta[produtoId] = doProduto;
  }
  return resposta;
}
````

Crie `functions/api/cliente/precos.ts`:

````ts
import { dependenciasPadrao, type ContextoPages } from '../../../src/lib/api/ambiente';
import { ROTAS } from '../../../src/lib/api/roteador';

export const onRequestGet = (contexto: ContextoPages) =>
  ROTAS['cliente/precos'].tratar(contexto.request, dependenciasPadrao(contexto.env, contexto.waitUntil?.bind(contexto)));
````

Aplique com `git apply`:

````diff
diff --git a/src/lib/api/tipos.ts b/src/lib/api/tipos.ts
index 77bd79e..750e4f0 100644
--- a/src/lib/api/tipos.ts
+++ b/src/lib/api/tipos.ts
@@ -132,3 +132,8 @@ export type PedidoDeCadastro = { dados: DadosDoCliente; codigo: string; aceite:
 export type ContaDoCliente = { nome: string; dados: DadosDoCliente; alteradoEm: string };
 /** `POST /api/cliente/dados`: os dados novos (o e-mail e o CNPJ ficam como estão) e a versão que a tela abriu. */
 export type PedidoSalvarDados = { dados: DadosDoCliente; alteradoEm: string };
+/**
+ * `GET /api/cliente/precos` (fase 8b3): `{ <id do produto>: { <id do valor do eixo principal, ou "_">: centavos } }` só com os
+ * preços da categoria de quem pede. Sem o nome nem o id da categoria: o cliente não sabe que existem duas.
+ */
+export type PrecosDoCliente = Record<string, Record<string, number>>;
````

````diff
diff --git a/src/lib/api/ambiente.ts b/src/lib/api/ambiente.ts
index 546dd94..d28d4b4 100644
--- a/src/lib/api/ambiente.ts
+++ b/src/lib/api/ambiente.ts
@@ -1,4 +1,6 @@
 import config from '../../../content/config.json';
+import precosDoDeploy from '../../../content/precos.json';
+import type { CategoriaDePreco } from '../precos/categorias';
 
 /** Armazém chave-valor no formato do Workers KV (só o que a API usa). */
 export interface ArmazemChaveValor {
@@ -51,12 +53,17 @@ export type Ambiente = {
 /** O que a API sabe da loja (Configurações do painel): o nome e os contatos que os e-mails dos clientes mostram. */
 export type LojaDaApi = { nome: string; email: string; whatsapp: string };
 
-export type FetchApi = (entrada: string, init?: RequestInit & { duplex?: 'half' }) => Promise<Response>;
+/** O `precos` do `content/precos.json`: `{ produto: { valor do eixo principal ou "_": { lojista?, atacado? } } }`, em centavos. */
+export type TabelaDePrecos = Record<string, Record<string, Partial<Record<CategoriaDePreco, number>>>>;
+
+export type FetchApi =(entrada: string, init?: RequestInit & { duplex?: 'half' }) => Promise<Response>;
 
 /** Tudo o que os tratadores da API pedem de fora, para os testes trocarem relógio, espera e rede. */
 export type Dependencias = {
   env: Ambiente;
   loja: LojaDaApi;
+  /** Os preços das duas categorias (fase 8b3). Só `GET /api/cliente/precos` os lê, e só devolve os da categoria de quem pede. */
+  precos: TabelaDePrecos;
   fetch: FetchApi;
   /** Milissegundos desde 1970. */
   agora: () => number;
@@ -77,6 +84,8 @@ export function dependenciasPadrao(env: Ambiente, waitUntil?: (tarefa: Promise<u
     env,
     // O deploy empacota o `content/config.json` junto com as Functions: uma mudança em Configurações chega aqui no deploy seguinte.
     loja: { nome: config.loja.nome, email: config.loja.email, whatsapp: config.loja.whatsapp },
+    // O mesmo vale para os preços: o deploy empacota o `content/precos.json`, e um preço publicado no painel chega aqui no deploy seguinte.
+    precos: precosDoDeploy.precos,
     // Uma seta, e não `fetch` solto: nos Workers, chamar `deps.fetch(...)` com `this` trocado dá "Illegal invocation".
     fetch: (entrada, init) => fetch(entrada, init),
     agora: () => Date.now(),
````

````diff
diff --git a/src/lib/api/cliente.ts b/src/lib/api/cliente.ts
index 0e1107f..d1f11c8 100644
--- a/src/lib/api/cliente.ts
+++ b/src/lib/api/cliente.ts
@@ -8,9 +8,10 @@ import { alterarCliente, apagarCliente, confirmarEmail, inserirCliente, obterCli
 import { lerJson } from './corpo';
 import { enviarEmail } from './email';
 import { emailDeNovoPedido, emailDoCodigoDeAcesso, emailDoCodigoDoCadastro, type ContextoDoEmail } from './emails-de-clientes';
+import { precosDaCategoria } from './precos-do-cliente';
 import { exigirAmbiente, exigirJson, exigirOrigem, ipDoCliente } from './protecao';
 import { comTratamento, ErroApi, respostaJson, respostaVazia } from './respostas';
-import { cookieDeSaidaDoCliente, cookieDoCliente, exigirSessaoDoCliente, tokenDoCookie } from './sessao-do-cliente';
+import { cookieDeSaidaDoCliente, cookieDoCliente, exigirSessaoDoCliente, semSessaoDoCliente, tokenDoCookie } from './sessao-do-cliente';
 import type { ClienteDoPainel, ContaDoCliente, RespostaEntrar } from './tipos';
 import { conferirTurnstile } from './turnstile';
 
@@ -189,6 +190,21 @@ export function manipularConta(request: Request, deps: Dependencias): Promise<Re
   });
 }
 
+/**
+ * `GET /api/cliente/precos`: os preços da categoria do cliente da sessão, só os centavos, sem o nome nem o id dela (spec da fase 8,
+ * §7.1 e §7.7). Sem cookie com a forma de um token é 401 antes de tocar o banco: o visitante anônimo nunca gasta uma consulta.
+ * `private, no-store`: nenhum cache, do navegador ou da Cloudflare, guarda uma resposta que depende de quem pede.
+ */
+export function manipularPrecos(request: Request, deps: Dependencias): Promise<Response> {
+  return comTratamento(async () => {
+    if (!tokenDoCookie(request.headers.get('cookie'))) throw semSessaoDoCliente();
+    const db = await bancoDoCliente(deps);
+    const { cliente } = await exigirSessaoDoCliente(request, deps, db);
+    if (!cliente.categoria) throw semSessaoDoCliente();
+    return respostaJson(precosDaCategoria(deps.precos, cliente.categoria), 200, { 'cache-control': 'private, no-store' });
+  });
+}
+
 /**
  * `POST /api/cliente/dados`: `{ dados, alteradoEm }` → a conta como ficou (spec §7.8). O e-mail e o CNPJ ficam como estão (só a
  * loja muda). Se a loja mudou o cadastro depois que a tela abriu, 409: a tela recarrega antes de gravar por cima.
````

````diff
diff --git a/src/lib/api/roteador.ts b/src/lib/api/roteador.ts
index e2feddf..fa9d8b6 100644
--- a/src/lib/api/roteador.ts
+++ b/src/lib/api/roteador.ts
@@ -6,6 +6,7 @@ import {
   manipularExcluirConta,
   manipularPedirCadastro,
   manipularPedirCodigo,
+  manipularPrecos,
   manipularSairDoCliente,
   manipularSalvarDados,
 } from './cliente';
@@ -52,6 +53,7 @@ export const ROTAS = {
   'cliente/cadastro': { metodo: 'POST', tratar: manipularPedirCadastro },
   'cliente/conta': { metodo: 'GET', tratar: manipularConta },
   'cliente/dados': { metodo: 'POST', tratar: manipularSalvarDados },
+  'cliente/precos': { metodo: 'GET', tratar: manipularPrecos },
   'cliente/excluir': { metodo: 'POST', tratar: manipularExcluirConta },
 } as const satisfies Record<string, Rota>;
 
````

````diff
diff --git a/src/lib/api/teste-api.ts b/src/lib/api/teste-api.ts
index dd8ccb8..0720f26 100644
--- a/src/lib/api/teste-api.ts
+++ b/src/lib/api/teste-api.ts
@@ -1,5 +1,5 @@
 import { conteudoExemplo } from '../conteudo/exemplo';
-import type { Ambiente, Dependencias, LojaDaApi } from './ambiente';
+import type { Ambiente, Dependencias, LojaDaApi, TabelaDePrecos } from './ambiente';
 import { URL_DO_RESEND } from './email';
 import { ITERACOES_MINIMAS, gerarHashSenha } from './senha';
 import { cookieDeSessao } from './sessao';
@@ -18,6 +18,11 @@ export const TOKEN_DE_TESTE = 'token-falso-so-para-testes';
 export const REPO_DE_TESTE = 'loja/catalogo';
 export const INSTANTE_INICIAL = Date.UTC(2026, 9, 2, 15, 0, 0);
 export const LOJA_DE_TESTE: LojaDaApi = { nome: 'Loja de Teste', email: 'loja@loja.test', whatsapp: '554935552636' };
+/** Os preços de mentira dos testes: o Nº 03 da coleira só tem preço de Lojista, e o cinto (sem eixos) tem os dois. */
+export const PRECOS_DE_TESTE: TabelaDePrecos = {
+  'coleira-teste': { 'n-02': { lojista: 780, atacado: 690 }, 'n-03': { lojista: 820 } },
+  'cinto-teste': { _: { lojista: 8900, atacado: 7900 } },
+};
 export const CHAVE_DO_RESEND_DE_TESTE = 'chave-do-resend-so-para-testes';
 export const SEGREDO_DO_CLIENTE_DE_TESTE = 'segredo-dos-codigos-so-para-testes-0123456789';
 export const SEGREDO_DO_TURNSTILE_DE_TESTE = 'segredo-do-turnstile-so-para-testes';
@@ -55,6 +60,7 @@ export async function criarAmbienteDeTeste(
   const deps: Dependencias = {
     env,
     loja: LOJA_DE_TESTE,
+    precos: PRECOS_DE_TESTE,
     fetch: rede,
     agora: () => agora,
     esperar: async (ms) => {
````

````diff
diff --git a/src/lib/api/teste-cliente.ts b/src/lib/api/teste-cliente.ts
index 9cdaabf..c600876 100644
--- a/src/lib/api/teste-cliente.ts
+++ b/src/lib/api/teste-cliente.ts
@@ -1,6 +1,7 @@
 import { CLIENTE_VALIDO } from '../clientes/teste-clientes';
 import { TOKEN_DO_TURNSTILE_DE_TESTE } from '../clientes/turnstile';
 import type { DadosDoCliente } from '../clientes/dados';
+import type { CategoriaDePreco } from '../precos/categorias';
 import type { Ambiente } from './ambiente';
 import { prepararBanco } from './banco';
 import { inserirCliente } from './clientes-no-banco';
@@ -24,9 +25,9 @@ export async function criarAmbienteDoCliente(extras: Partial<Ambiente> = {}) {
     const texto = await r.text();
     return { status: r.status, cabecalhos: r.headers, corpo: texto ? JSON.parse(texto) : null };
   };
-  const cadastrar = async (situacao: SituacaoDoCliente = 'ativo', dados: DadosDoCliente = CLIENTE_VALIDO) => {
+  const cadastrar = async (situacao: SituacaoDoCliente = 'ativo', dados: DadosDoCliente = CLIENTE_VALIDO, categoria: CategoriaDePreco = 'lojista') => {
     await prepararBanco(amb.banco);
-    return inserirCliente(amb.banco, { dados, situacao, categoria: situacao === 'pendente' ? null : 'lojista', emailConfirmado: false, agora: amb.deps.agora() });
+    return inserirCliente(amb.banco, { dados, situacao, categoria: situacao === 'pendente' ? null : categoria, emailConfirmado: false, agora: amb.deps.agora() });
   };
   /** O último código que chegou ao e-mail (o número do assunto), depois de terminar os envios adiados. */
   const ultimoCodigo = async (email: string) => {
````

````diff
diff --git a/scripts/painel/servidor.ts b/scripts/painel/servidor.ts
index 4e3b607..f433eb3 100644
--- a/scripts/painel/servidor.ts
+++ b/scripts/painel/servidor.ts
@@ -64,9 +64,14 @@ export async function iniciarServidorDoPainel(opcoes: OpcoesDoServidor): Promise
     TURNSTILE_SECRET: SEGREDO_DO_TURNSTILE,
   };
   const config = JSON.parse(String(opcoes.arquivos['content/config.json'])) as { loja: Dependencias['loja'] };
+  // Como no deploy: os preços são os do `content/precos.json` de quando o servidor subiu (publicar pelo painel não os muda aqui).
+  const precos = opcoes.arquivos['content/precos.json']
+    ? (JSON.parse(String(opcoes.arquivos['content/precos.json'])) as { precos: Dependencias['precos'] }).precos
+    : {};
   const deps: Dependencias = {
     env,
     loja: { nome: config.loja.nome, email: config.loja.email, whatsapp: config.loja.whatsapp },
+    precos,
     fetch: (url, init) => {
       if (url === URL_DO_RESEND) return resend.fetch(url, init);
       if (url === URL_DO_TURNSTILE) return turnstile.fetch(url, init);
````

- [ ] **Passo 4: rode e veja passar**

```bash
npx tsc --noEmit
npx vitest run src/lib/api/precos-do-cliente.test.ts src/lib/api/roteador.test.ts src/lib/api/independencia.test.ts scripts/painel/servidor.test.ts src/lib/precos/isolamento.test.ts
npx vitest run
```

Esperado: `tsc` sem saída; `Test Files  5 passed (5)` e `Tests  75 passed (75)`; na suíte inteira, `Test Files  195 passed (195)` e `Tests  1843 passed (1843)`.

- [ ] **Passo 5: confira que o deploy empacota os preços**

```bash
npx --yes wrangler@4.147.0 pages functions build functions --outdir "<pasta temporária>"
```

Esperado: `Compiled Worker successfully`. Depois, o id do produto que está em `content/precos.json` (hoje `cinto-para-carpinteiro-couro-cromo`) aparece no `index.js` gerado:

```bash
grep -c "cinto-para-carpinteiro-couro-cromo" "<pasta temporária>/index.js"
```

Esperado: um número maior que 0 (no protótipo, 2). É o mesmo passo que o Pages roda no deploy. Se o npm falhar com `ECOMPROMISED`, rode de novo. Se o `npx` deixar `node` do wrangler e `workerd.exe` abertos, encerre-os pelo PowerShell (processos `node.exe` com "wrangler" na linha de comando, depois `workerd`). Apague a pasta temporária.

- [ ] **Passo 6: commit**

```bash
git add -A
git commit -m "feat: GET /api/cliente/precos devolve só os centavos da categoria do cliente, sem o nome dela e sem cache"
```

---

### Task 2: os preços e a conta na memória da página

O site precisa saber, só enquanto a página está aberta, os preços e os dados de quem entrou:
- **`area-na-memoria.ts`** guarda os dois juntos (duas chamadas ao mesmo tempo). Quem não entrou é `anonimo` e a API nunca é chamada.
- **Quando busca:**
  - pedidos ao mesmo tempo viram uma busca só;
  - o que já está na memória vale por 5 minutos;
  - `renovar` busca de novo na hora e mostra o que já tinha até o novo chegar;
  - sem rede, vira `erro`, e "tentar de novo" carrega (uma falha depois de carregar mantém os dados que havia).
- **Quando esquece:** sair, ou um 401 (a loja bloqueou), apaga o sinal e a memória. Uma resposta que chega depois de sair não vale para quem entrar em seguida.
- **`useAreaDoCliente`** é o gancho das telas: lê o armazém e dispara a busca quando há sinal de quem entrou.

**Arquivos:**
- Criar: `src/lib/clientes/area-na-memoria.ts`, `src/componentes/clientes/useAreaDoCliente.ts`
- Modificar: `src/lib/clientes/api-do-site.ts`, `src/lib/clientes/teste-site.ts`
- Testes: criar `src/lib/clientes/area-na-memoria.test.ts`, `src/componentes/clientes/useAreaDoCliente.test.tsx`

**Interfaces:**
- Consome: `criarApiDoSite`, `armazemDoSinal` (8b2) e `PrecosDoCliente` (Task 1).
- Produz:
  - `ApiDoSite.precos()`;
  - `AreaDoCliente` (`anonimo | carregando | erro | pronto`), `criarArmazemDaArea`, `armazemDaArea` e `VALIDADE_NA_MEMORIA_MS`;
  - `useAreaDoCliente({ renovar?, armazem? })`;
  - `entrarNoSite(email?)` e `armazenamento` em `criarSiteDeTeste` (só para testes).

- [ ] **Passo 1: escreva os testes**

Crie `src/lib/clientes/area-na-memoria.test.ts`:

````ts
// @vitest-environment jsdom
import { describe, expect, it, vi } from 'vitest';
import { mudarSituacao } from '../api/clientes-no-banco';
import { PRECOS_DE_TESTE } from '../api/teste-api';
import { criarApiDoSite } from './api-do-site';
import { criarArmazemDaArea, VALIDADE_NA_MEMORIA_MS } from './area-na-memoria';
import { outroCliente } from './teste-clientes';
import { criarSiteDeTeste } from './teste-site';

const LOJISTA = { 'coleira-teste': { 'n-02': 780, 'n-03': 820 }, 'cinto-teste': { _: 8900 } };

/** Um cliente que entrou pelo site, com o relógio e a rede que o teste controla. */
async function entrou() {
  const site = await criarSiteDeTeste();
  const cliente = await site.cadastrar();
  let agora = Date.now();
  let semRede = false;
  const chamadas: string[] = [];
  const buscar = (entrada: string, init?: RequestInit) => {
    chamadas.push(new URL(entrada, 'https://catalogo.test').pathname);
    return semRede ? Promise.reject(new Error('rede')) : site.buscar(entrada, init);
  };
  const api = criarApiDoSite(buscar, site.sinal);
  await site.entrarNoSite();
  chamadas.length = 0;
  const armazem = criarArmazemDaArea({ api, sinal: site.sinal, agora: () => agora });
  return { site, cliente, armazem, chamadas, avancar: (ms: number) => void (agora += ms), cortarARede: (corte: boolean) => void (semRede = corte) };
}

describe('a área do cliente na memória da página', () => {
  it('quem não entrou é anônimo e nunca faz uma chamada à API', async () => {
    const site = await criarSiteDeTeste();
    const buscar = vi.fn(site.buscar);
    const armazem = criarArmazemDaArea({ api: criarApiDoSite(buscar, site.sinal), sinal: site.sinal });
    expect(armazem.obter()).toEqual({ estado: 'anonimo' });
    expect(armazem.obterServidor()).toEqual({ estado: 'anonimo' });
    await armazem.carregar();
    await armazem.recarregar();
    expect([armazem.obter().estado, buscar.mock.calls]).toEqual(['anonimo', []]);
  });

  it('quem entrou começa "carregando" e passa a "pronto" com os preços da categoria e os dados da conta', async () => {
    const { armazem } = await entrou();
    expect(armazem.obter()).toEqual({ estado: 'carregando' });
    await armazem.carregar();
    const area = armazem.obter();
    expect(area.estado).toBe('pronto');
    if (area.estado !== 'pronto') return;
    expect(area.precos).toEqual(LOJISTA);
    expect(area.conta.dados.razaoSocial).toBe('Agropecuária Boa Vista Ltda');
    expect(JSON.stringify(area)).not.toMatch(/atacado|categoria/i);
    expect(armazem.obter()).toBe(area);
  });

  it('pedidos ao mesmo tempo viram uma busca só, e o que já está na memória vale por 5 minutos', async () => {
    const { armazem, chamadas, avancar } = await entrou();
    await Promise.all([armazem.carregar(), armazem.carregar(), armazem.carregar()]);
    expect(chamadas.toSorted()).toEqual(['/api/cliente/conta', '/api/cliente/precos']);
    await armazem.carregar();
    expect(chamadas).toHaveLength(2);
    avancar(VALIDADE_NA_MEMORIA_MS - 1);
    await armazem.carregar();
    expect(chamadas).toHaveLength(2);
    avancar(2);
    await armazem.carregar();
    expect(chamadas).toHaveLength(4);
  });

  it('renovar busca de novo na hora, e a tela continua com o que tinha até chegar o novo', async () => {
    const { armazem, chamadas, site } = await entrou();
    await armazem.carregar();
    const antes = armazem.obter();
    site.deps.precos = { 'cinto-teste': { _: { lojista: 9100 } } };
    const busca = armazem.carregar({ renovar: true });
    expect(armazem.obter()).toBe(antes);
    await busca;
    expect(chamadas).toHaveLength(4);
    expect(armazem.obter()).toMatchObject({ estado: 'pronto', precos: { 'cinto-teste': { _: 9100 } } });
    site.deps.precos = PRECOS_DE_TESTE;
  });

  it('sem rede é "erro", "tentar de novo" carrega, e uma falha depois de carregar deixa os dados que já havia', async () => {
    const { armazem, cortarARede } = await entrou();
    cortarARede(true);
    await armazem.carregar();
    expect(armazem.obter()).toEqual({ estado: 'erro' });
    cortarARede(false);
    const tentando = armazem.recarregar();
    expect(armazem.obter()).toEqual({ estado: 'carregando' });
    await tentando;
    expect(armazem.obter().estado).toBe('pronto');
    const pronto = armazem.obter();
    cortarARede(true);
    await armazem.recarregar();
    expect(armazem.obter()).toBe(pronto);
  });

  it('um 401 (a loja bloqueou) apaga o sinal: a página volta a ser a de quem não entrou, sem os dados', async () => {
    const { armazem, cliente, site } = await entrou();
    await armazem.carregar();
    await mudarSituacao(site.banco, cliente.id, 'ativo', 'bloqueado', null, site.deps.agora());
    await armazem.recarregar();
    expect([armazem.obter(), site.sinal.obter()]).toEqual([{ estado: 'anonimo' }, null]);
  });

  it('sair apaga os dados da memória, e quem entra depois não vê os de quem saiu', async () => {
    const { armazem, site } = await entrou();
    await armazem.carregar();
    await site.api.sair();
    expect(armazem.obter()).toEqual({ estado: 'anonimo' });
    await site.cadastrar('ativo', outroCliente({ email: 'outro@x.com.br' }), 'atacado');
    await site.entrarNoSite('outro@x.com.br');
    expect(armazem.obter()).toEqual({ estado: 'carregando' });
    await armazem.carregar();
    expect(armazem.obter()).toMatchObject({ estado: 'pronto', precos: { 'coleira-teste': { 'n-02': 690 } }, conta: { dados: { razaoSocial: 'Pet Shop Exemplo Ltda' } } });
  });

  it('o que chega depois de sair não é guardado', async () => {
    const { armazem, site } = await entrou();
    const aCaminho = armazem.carregar();
    site.sinal.apagar();
    expect(armazem.obter()).toEqual({ estado: 'anonimo' });
    await site.cadastrar('ativo', outroCliente({ email: 'outro@x.com.br' }), 'atacado');
    await site.entrarNoSite('outro@x.com.br');
    // A resposta de quem saiu chega quando outra pessoa já entrou: não vale para ela.
    await aCaminho;
    expect(armazem.obter()).toEqual({ estado: 'carregando' });
  });

  it('avisa quem assina quando entra, sai ou termina de carregar', async () => {
    const { armazem, site } = await entrou();
    const ouvinte = vi.fn();
    const cancelar = armazem.assinar(ouvinte);
    await armazem.carregar();
    expect(ouvinte).toHaveBeenCalled();
    ouvinte.mockClear();
    site.sinal.apagar();
    expect(ouvinte).toHaveBeenCalled();
    cancelar();
  });

  it('só o sinal com o nome vai para o localStorage: os preços e a conta ficam na memória', async () => {
    const { armazem, site } = await entrou();
    await armazem.carregar();
    const guardado = [site.armazenamento.getItem('pc-cliente-v1'), site.armazenamento.getItem('ra-pedido-v1')];
    expect(guardado).toEqual(['{"nome":"Boa Vista Agro"}', null]);
    expect(JSON.stringify(guardado)).not.toMatch(/780|8900|11\.222|11222/);
  });
});
````

Crie `src/componentes/clientes/useAreaDoCliente.test.tsx`:

````tsx
// @vitest-environment jsdom
import { act, render, screen, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { criarApiDoSite } from '@/lib/clientes/api-do-site';
import { criarArmazemDaArea, type ArmazemDaArea } from '@/lib/clientes/area-na-memoria';
import { criarSiteDeTeste } from '@/lib/clientes/teste-site';
import { useAreaDoCliente } from './useAreaDoCliente';

function Situacao({ armazem, renovar }: { armazem: ArmazemDaArea; renovar?: boolean }) {
  const area = useAreaDoCliente({ armazem, renovar });
  return <p>{area.estado === 'pronto' ? `pronto ${Object.keys(area.precos).join(',')}` : area.estado}</p>;
}

describe('useAreaDoCliente', () => {
  it('quem não entrou continua anônimo, sem chamar a API', async () => {
    const site = await criarSiteDeTeste();
    const buscar = vi.fn(site.buscar);
    const armazem = criarArmazemDaArea({ api: criarApiDoSite(buscar, site.sinal), sinal: site.sinal });
    render(<Situacao armazem={armazem} />);
    expect(screen.getByText('anonimo')).toBeInTheDocument();
    expect(buscar).not.toHaveBeenCalled();
  });

  it('quem entrou vê "carregando" e depois "pronto"; sair volta a anônimo', async () => {
    const site = await criarSiteDeTeste();
    await site.cadastrar();
    await site.entrarNoSite();
    const armazem = criarArmazemDaArea({ api: site.api, sinal: site.sinal });
    render(<Situacao armazem={armazem} />);
    await waitFor(() => expect(screen.getByText('pronto coleira-teste,cinto-teste')).toBeInTheDocument(), { timeout: 10_000 });
    await act(async () => site.sinal.apagar());
    expect(screen.getByText('anonimo')).toBeInTheDocument();
  });

  it('com renovar, busca de novo mesmo com os dados frescos na memória', async () => {
    const site = await criarSiteDeTeste();
    await site.cadastrar();
    await site.entrarNoSite();
    const buscar = vi.fn(site.buscar);
    const armazem = criarArmazemDaArea({ api: criarApiDoSite(buscar, site.sinal), sinal: site.sinal });
    await armazem.carregar();
    buscar.mockClear();
    render(<Situacao armazem={armazem} />);
    await act(async () => void (await Promise.resolve()));
    expect(buscar).not.toHaveBeenCalled();
    render(<Situacao armazem={armazem} renovar />);
    await waitFor(() => expect(buscar).toHaveBeenCalledTimes(2), { timeout: 10_000 });
  });
});
````

- [ ] **Passo 2: rode e veja falhar**

```bash
npx vitest run src/lib/clientes/area-na-memoria.test.ts src/componentes/clientes/useAreaDoCliente.test.tsx
```

Esperado: `Test Files  2 failed (2)` (nenhum teste chega a rodar), com `Cannot find module` dos dois arquivos que ainda não existem.

- [ ] **Passo 3: implemente**

O ajudante de teste `teste-site.ts` entra aqui, junto da implementação (os testes importam `entrarNoSite` dele).

Crie `src/lib/clientes/area-na-memoria.ts`:

````ts
import type { ContaDoCliente, PrecosDoCliente } from '../api/tipos';
import { criarApiDoSite, type ApiDoSite } from './api-do-site';
import { armazemDoSinal, type ArmazemDoSinal } from './sinal';

/**
 * O que o site sabe de quem entrou, só na memória da página (spec da fase 8, §7.7): os preços da categoria dele e os dados da
 * conta. Nada disso vai para o localStorage (só o sinal com o nome vai), para não ficar num computador compartilhado depois de
 * "Sair". `anonimo`: não entrou, e nenhuma chamada à API é feita.
 */
export type AreaDoCliente =
  | { estado: 'anonimo' }
  | { estado: 'carregando' }
  | { estado: 'erro' }
  | { estado: 'pronto'; precos: PrecosDoCliente; conta: ContaDoCliente };

/** Os preços carregados valem por 5 minutos nas páginas do produto; a página do pedido renova sempre que abre. */
export const VALIDADE_NA_MEMORIA_MS = 5 * 60 * 1000;

const ANONIMO: AreaDoCliente = { estado: 'anonimo' };
const CARREGANDO: AreaDoCliente = { estado: 'carregando' };
const ERRO: AreaDoCliente = { estado: 'erro' };

export type ArmazemDaArea = {
  assinar: (ouvinte: () => void) => () => void;
  /** A situação de agora (o mesmo objeto enquanto nada muda). Sem sinal de quem entrou, é sempre `anonimo`. */
  obter: () => AreaDoCliente;
  /** No HTML estático e na hidratação, ninguém entrou. */
  obterServidor: () => AreaDoCliente;
  /** Busca os preços e a conta. Junta pedidos ao mesmo tempo; `renovar` ignora o que já está na memória (mas o mostra até chegar o novo). */
  carregar: (opcoes?: { renovar?: boolean }) => Promise<void>;
  /** "Tentar de novo" depois de um erro. */
  recarregar: () => Promise<void>;
};

type Opcoes = { api: ApiDoSite; sinal: ArmazemDoSinal; agora?: () => number };

export function criarArmazemDaArea({ api, sinal, agora = () => Date.now() }: Opcoes): ArmazemDaArea {
  const ouvintes = new Set<() => void>();
  let dados: AreaDoCliente | null = null;
  let carregadoEm = 0;
  let emVoo: Promise<void> | null = null;
  /** Sobe quando o sinal some: o que ainda estava a caminho de quem saiu não é guardado. */
  let geracao = 0;
  let cancelarSinal: (() => void) | null = null;

  const avisar = () => ouvintes.forEach((ouvinte) => ouvinte());

  function esquecer() {
    dados = null;
    carregadoEm = 0;
    emVoo = null;
    geracao += 1;
  }

  function obter(): AreaDoCliente {
    if (!sinal.obter()) {
      if (dados !== null || emVoo !== null) esquecer();
      return ANONIMO;
    }
    return dados ?? CARREGANDO;
  }

  async function carregar({ renovar = false }: { renovar?: boolean } = {}): Promise<void> {
    if (!sinal.obter()) return void obter();
    if (emVoo) return emVoo;
    if (!renovar && dados?.estado === 'pronto' && agora() - carregadoEm < VALIDADE_NA_MEMORIA_MS) return;
    const minha = geracao;
    const busca = (async () => {
      try {
        const [precos, conta] = await Promise.all([api.precos(), api.conta()]);
        if (geracao !== minha || !sinal.obter()) return;
        dados = { estado: 'pronto', precos, conta };
        carregadoEm = agora();
      } catch {
        // Um 401 já apagou o sinal (a loja bloqueou, ou a sessão acabou): a página vira a de quem não entrou. Qualquer outra falha
        // deixa o que já estava na memória, ou vira "erro" quando não havia nada.
        if (geracao !== minha || !sinal.obter()) return;
        if (dados?.estado !== 'pronto') dados = ERRO;
      } finally {
        if (geracao === minha) emVoo = null;
        avisar();
      }
    })();
    emVoo = busca;
    if (dados?.estado === 'erro') {
      dados = null;
      avisar();
    }
    return busca;
  }

  return {
    assinar(ouvinte) {
      ouvintes.add(ouvinte);
      if (ouvintes.size === 1) {
        // Entrar, sair ou um 401 em qualquer lugar muda o sinal: a situação muda junto.
        cancelarSinal = sinal.assinar(() => {
          obter();
          avisar();
        });
      }
      return () => {
        ouvintes.delete(ouvinte);
        if (ouvintes.size === 0) {
          cancelarSinal?.();
          cancelarSinal = null;
        }
      };
    },
    obter,
    obterServidor: () => ANONIMO,
    carregar,
    recarregar: () => carregar({ renovar: true }),
  };
}

export const armazemDaArea = criarArmazemDaArea({ api: criarApiDoSite(), sinal: armazemDoSinal });
````

Crie `src/componentes/clientes/useAreaDoCliente.ts`:

````ts
import { useEffect, useSyncExternalStore } from 'react';
import { armazemDaArea, type AreaDoCliente, type ArmazemDaArea } from '@/lib/clientes/area-na-memoria';

type Opcoes = {
  /** A página do pedido renova sempre que abre: a mensagem do WhatsApp sai com os preços e os dados de agora. */
  renovar?: boolean;
  /** Só para testes. */
  armazem?: ArmazemDaArea;
};

/**
 * Os preços e a conta de quem entrou, da memória da página (spec da fase 8, §7.7). Quem não entrou é `anonimo` e a página não
 * chama a API; quem entrou dispara a busca ao abrir a página.
 */
export function useAreaDoCliente({ renovar = false, armazem = armazemDaArea }: Opcoes = {}): AreaDoCliente {
  const area = useSyncExternalStore(armazem.assinar, armazem.obter, armazem.obterServidor);
  const entrou = area.estado !== 'anonimo';
  useEffect(() => {
    if (entrou) void armazem.carregar({ renovar });
  }, [armazem, entrou, renovar]);
  return area;
}
````

Aplique com `git apply`:

````diff
diff --git a/src/lib/clientes/api-do-site.ts b/src/lib/clientes/api-do-site.ts
index c51b8cc..2f7722b 100644
--- a/src/lib/clientes/api-do-site.ts
+++ b/src/lib/clientes/api-do-site.ts
@@ -1,4 +1,4 @@
-import type { ContaDoCliente, PedidoDeCadastro, PedidoDeCodigo, RespostaEntrar } from '../api/tipos';
+import type { ContaDoCliente, PedidoDeCadastro, PedidoDeCodigo, PrecosDoCliente, RespostaEntrar } from '../api/tipos';
 import type { DadosDoCliente } from './dados';
 import { ErroDaApi, lerJsonDaApi, pedirNaApi, type Buscar } from '../painel/api';
 import { armazemDoSinal, type ArmazemDoSinal } from './sinal';
@@ -12,6 +12,8 @@ export type ApiDoSite = {
   sair(): Promise<void>;
   pedirCadastro(pedido: PedidoDeCadastro): Promise<void>;
   conta(): Promise<ContaDoCliente>;
+  /** Os preços da categoria de quem entrou, só os centavos (fase 8b3). Guardá-los é com `area-na-memoria.ts`, e só na memória. */
+  precos(): Promise<PrecosDoCliente>;
   salvarDados(dados: DadosDoCliente, alteradoEm: string): Promise<ContaDoCliente>;
   excluirConta(): Promise<void>;
 };
@@ -45,6 +47,7 @@ export function criarApiDoSite(buscar: Buscar = (entrada, init) => fetch(entrada
       await pedir('POST', 'cadastro', pedido);
     },
     conta: async () => lerJsonDaApi<ContaDoCliente>(await pedir('GET', 'conta')),
+    precos: async () => lerJsonDaApi<PrecosDoCliente>(await pedir('GET', 'precos')),
     async salvarDados(dados, alteradoEm) {
       const conta = await lerJsonDaApi<ContaDoCliente>(await pedir('POST', 'dados', { dados, alteradoEm }));
       sinal.gravar(conta.nome);
````

````diff
diff --git a/src/lib/clientes/teste-site.ts b/src/lib/clientes/teste-site.ts
index a8a47e1..bb78a4a 100644
--- a/src/lib/clientes/teste-site.ts
+++ b/src/lib/clientes/teste-site.ts
@@ -3,6 +3,7 @@ import { criarAmbienteDoCliente } from '../api/teste-cliente';
 import { ORIGEM_DE_TESTE } from '../api/teste-api';
 import { criarApiDoSite } from './api-do-site';
 import { criarArmazemDoSinal } from './sinal';
+import { TOKEN_DO_TURNSTILE_DE_TESTE } from './turnstile';
 
 /**
  * Só para os testes das páginas do cliente: a API de verdade sobre o banco e o Resend de mentira, um "navegador" que guarda o
@@ -27,5 +28,11 @@ export async function criarSiteDeTeste(extras: Parameters<typeof criarAmbienteDo
     removeItem: (chave: string) => void guardado.delete(chave),
   } as Storage;
   const sinal = criarArmazemDoSinal(() => armazenamento);
-  return { ...amb, buscar, sinal, api: criarApiDoSite(buscar, sinal), cookieDoNavegador: () => cookie };
+  const api = criarApiDoSite(buscar, sinal);
+  /** Pede o código, lê no e-mail e entra pela API do site: o cookie e o sinal ficam no "navegador". */
+  const entrarNoSite = async (email = 'compras@boavista.com.br') => {
+    await api.pedirCodigo({ email, finalidade: 'entrar', turnstile: TOKEN_DO_TURNSTILE_DE_TESTE });
+    return api.entrar(email, (await amb.ultimoCodigo(email))!);
+  };
+  return { ...amb, buscar, sinal, api, entrarNoSite, armazenamento, cookieDoNavegador: () => cookie };
 }
````

- [ ] **Passo 4: rode e veja passar**

```bash
npx tsc --noEmit
npx vitest run src/lib/clientes/area-na-memoria.test.ts src/componentes/clientes/useAreaDoCliente.test.tsx
npx vitest run
```

Esperado: `tsc` sem saída; `Test Files  2 passed (2)` e `Tests  13 passed (13)`; na suíte inteira, `Test Files  197 passed (197)` e `Tests  1856 passed (1856)`.

- [ ] **Passo 5: commit**

```bash
git add -A
git commit -m "feat: o site guarda os preços e a conta de quem entrou só na memória da página, e o anônimo não chama a API"
```

---

### Task 3: as contas do pedido (preço por tamanho, valor das linhas, total e "sob consulta")

Funções puras, em centavos inteiros, que servem à página do produto, ao pedido e à mensagem:
- **A chave do preço** de um valor: o próprio id do valor quando o eixo principal é de texto (tamanho, cinta…); a chave única `_` sem eixos ou com o principal de cor. As Sortidas usam o preço da linha.
- **`valorizarPedido`** multiplica a quantidade de cada linha pelo preço e soma os itens e o pedido. A soma só conta o que tem preço, e diz se faltou algum.
- **`valorDaGrade`** faz a mesma conta com as quantidades da grade aberta na página do produto.
- **Os textos:** "R$ 310,40", "R$ 144,00 + itens sob consulta", "sob consulta"; e a conta de uma linha, "15 × R$ 9,60 = R$ 144,00" (na mensagem, "15 un. × …").
- **`reaisComSimbolo`** escreve os centavos em reais. É a mesma conta de `formatarReais` do painel, repetida aqui porque o site não pode importar de `lib/precos/`.
- **`LinhaResumo.chave`** (o id do valor principal, ou `_`) é o que liga a linha ao preço.

**Arquivos:**
- Criar: `src/lib/pedido/valores.ts`, `src/lib/texto/reais.ts`
- Modificar: `src/lib/pedido/resumo.ts`
- Testes: criar `src/lib/pedido/valores.test.ts`, `src/lib/texto/reais.test.ts`

**Interfaces:**
- Consome: `ResumoItem`/`LinhaResumo` (`resumo.ts`), `CHAVE_SEM_EIXOS`, `Quantidades`, `PrecosDoCliente` (Task 1).
- Produz:
  - `reaisComSimbolo(centavos)`;
  - `PrecosDoProduto`, `Total`, `LinhaValorizada`, `ItemValorizado`;
  - `chaveDoPreco`, `precoDoValor`, `somar`, `textoDoTotal`, `valorDaGrade`, `valorizarItem`, `valorizarPedido`, `textoDaConta`;
  - o campo `chave` em `LinhaResumo`.

- [ ] **Passo 1: escreva os testes**

Crie `src/lib/texto/reais.test.ts`:

````ts
import { describe, expect, it } from 'vitest';
import { formatarReais } from '../precos/dinheiro';
import { reaisComSimbolo } from './reais';

describe('reaisComSimbolo', () => {
  it('escreve os centavos em reais, com ponto nos milhares e vírgula nos centavos', () => {
    expect(
      [1, 5, 99, 100, 780, 960, 14400, 123456, 99999999].map(reaisComSimbolo),
    ).toEqual(['R$ 0,01', 'R$ 0,05', 'R$ 0,99', 'R$ 1,00', 'R$ 7,80', 'R$ 9,60', 'R$ 144,00', 'R$ 1.234,56', 'R$ 999.999,99']);
  });

  it('é a mesma conta do painel (formatarReais), só com o R$ na frente', () => {
    for (const centavos of [1, 9, 10, 99, 100, 101, 999, 1000, 12345, 100000, 987654, 4567890, 99999999]) {
      expect(reaisComSimbolo(centavos)).toBe(`R$ ${formatarReais(centavos)}`);
    }
  });
});
````

Crie `src/lib/pedido/valores.test.ts`:

````ts
import { describe, expect, it } from 'vitest';
import type { PrecosDoCliente } from '../api/tipos';
import { conteudoExemplo } from '../conteudo/exemplo';
import { gerarCatalogo } from '../conteudo/indice';
import { ITEM_UNICO } from '../precos/esquema';
import { pedidoVazio, type ItemPedido, type Pedido } from './pedido';
import { resumirPedido } from './resumo';
import { chaveDoPreco, precoDoValor, somar, textoDaConta, textoDoTotal, valorDaGrade, valorizarItem, valorizarPedido } from './valores';

/** Catálogo de exemplo com as três formas: cinto sem eixos, bainha com um eixo (10" e 12") e coleira com dois (Nº × cor). */
function produtos() {
  const conteudo = conteudoExemplo();
  conteudo.produtos[1] = {
    ...conteudo.produtos[1],
    grade: {
      principal: { nome: 'Tamanho do facão', tipo: 'texto', valores: [{ id: '10', rotulo: '10"' }, { id: '12', rotulo: '12"', ref: '2312' }] },
      secundario: null,
      indisponiveis: [],
    },
  };
  return gerarCatalogo(conteudo, '2026-10-01T12:00:00.000Z').produtos;
}

const coleira: ItemPedido = { produtoId: 'coleira-teste', nome: 'Coleira Teste', quantidades: { 'n-03|preto': 10, 'n-03|azul': 5, 'n-04|azul': 6 } };
const cinto: ItemPedido = { produtoId: 'cinto-teste', nome: 'Cinto Teste', quantidades: { _: 6 } };
const bainha: ItemPedido = { produtoId: 'bainha-teste', nome: 'Bainha Teste', quantidades: { '10': 4, '12': 2 } };
const comItens = (...itens: ItemPedido[]): Pedido => ({ ...pedidoVazio(), itens });

// O Nº 04 da coleira não tem preço: "sob consulta".
const PRECOS: PrecosDoCliente = { 'coleira-teste': { 'n-03': 820 }, 'cinto-teste': { _: 8900 }, 'bainha-teste': { '10': 1500, '12': 1800 } };

describe('a chave do preço', () => {
  it('é o id do valor do eixo principal de texto; sem eixos ou com o principal de cor, é a chave única', () => {
    expect(chaveDoPreco({ tipo: 'texto' }, 'n-03')).toBe('n-03');
    expect(chaveDoPreco({ tipo: 'cor' }, 'preto')).toBe('_');
    expect(chaveDoPreco({ tipo: 'cor' }, 'sortidas')).toBe('_');
    expect(chaveDoPreco(null, '_')).toBe('_');
    // A mesma chave única que o painel grava (spec §6.1): o site não importa lib/precos, então o teste amarra as duas.
    expect(chaveDoPreco(null, '_')).toBe(ITEM_UNICO);
  });

  it('precoDoValor devolve null sem preço, com preço inválido ou sem a tabela do produto', () => {
    expect(precoDoValor({ tipo: 'texto' }, 'n-03', { 'n-03': 820 })).toBe(820);
    expect(precoDoValor({ tipo: 'texto' }, 'n-04', { 'n-03': 820 })).toBeNull();
    expect(precoDoValor({ tipo: 'texto' }, 'n-03', undefined)).toBeNull();
    expect(precoDoValor({ tipo: 'texto' }, 'constructor', {})).toBeNull();
    expect(precoDoValor({ tipo: 'texto' }, 'n-03', { 'n-03': 0 })).toBeNull();
    expect(precoDoValor({ tipo: 'texto' }, 'n-03', { 'n-03': 1.5 })).toBeNull();
  });
});

describe('valorizarPedido', () => {
  it('multiplica a quantidade de cada linha pelo preço do tamanho, e soma os itens e o pedido', () => {
    const itens = resumirPedido(comItens(coleira, cinto, bainha), produtos());
    const { itens: valorizados, total } = valorizarPedido(itens, PRECOS);
    const [vColeira, vCinto, vBainha] = valorizados;
    // Nº 03 tem preço (15 un. × R$ 8,20); o Nº 04 não tem e fica de fora da soma.
    expect(vColeira.linhas.map((l) => [l.linha.chave, l.linha.quantidade, l.unitario, l.valor])).toEqual([
      ['n-03', 15, 820, 12300],
      ['n-04', 6, null, null],
    ]);
    expect(vColeira.total).toEqual({ centavos: 12300, semPreco: true });
    expect(vCinto.linhas.map((l) => [l.linha.chave, l.unitario, l.valor])).toEqual([['_', 8900, 53400]]);
    expect(vCinto.total).toEqual({ centavos: 53400, semPreco: false });
    expect(vBainha.linhas.map((l) => l.valor)).toEqual([6000, 3600]);
    expect(total).toEqual({ centavos: 75300, semPreco: true });
  });

  it('um produto sem nenhum preço fica todo "sob consulta"; o pedido sem preço nenhum não tem total em reais', () => {
    const itens = resumirPedido(comItens(coleira), produtos());
    const { itens: [item], total } = valorizarPedido(itens, {});
    expect(item.total).toEqual({ centavos: null, semPreco: true });
    expect(total).toEqual({ centavos: null, semPreco: true });
    expect(textoDoTotal(total)).toBe('sob consulta');
  });

  it('as Sortidas usam o preço da linha (o tamanho), e uma cor a mais não muda o preço', () => {
    const sortidas: ItemPedido = { produtoId: 'coleira-teste', nome: 'Coleira Teste', quantidades: { 'n-03|sortidas': 20, 'n-03|preto': 10 } };
    const [resumo] = resumirPedido(comItens(sortidas), produtos());
    expect(valorizarItem(resumo, PRECOS['coleira-teste']).total).toEqual({ centavos: 30 * 820, semPreco: false });
  });

  it('o preço da tabela de outro produto não entra', () => {
    const [resumo] = resumirPedido(comItens(cinto), produtos());
    expect(valorizarItem(resumo, PRECOS['coleira-teste']).total).toEqual({ centavos: null, semPreco: true });
  });
});

describe('os textos dos valores', () => {
  const [item] = valorizarPedido(resumirPedido(comItens(coleira), produtos()), PRECOS).itens;

  it('"15 × R$ 8,20 = R$ 123,00" na página e "15 un. × …" na mensagem; sem preço, "preço sob consulta"', () => {
    expect(textoDaConta(item.linhas[0], false)).toBe('15 × R$ 8,20 = R$ 123,00');
    expect(textoDaConta(item.linhas[0], true)).toBe('15 un. × R$ 8,20 = R$ 123,00');
    expect(textoDaConta(item.linhas[1], false)).toBe('6 un. · preço sob consulta');
    expect(textoDaConta(item.linhas[1], true)).toBe('6 un. · preço sob consulta');
  });

  it('o total diz "+ itens sob consulta" quando falta preço e "sob consulta" quando não há nenhum', () => {
    expect(textoDoTotal({ centavos: 31040, semPreco: false })).toBe('R$ 310,40');
    expect(textoDoTotal({ centavos: 14400, semPreco: true })).toBe('R$ 144,00 + itens sob consulta');
    expect(textoDoTotal({ centavos: null, semPreco: true })).toBe('sob consulta');
    expect(somar([])).toEqual({ centavos: null, semPreco: false });
    expect(somar([{ centavos: 100, semPreco: false }, { centavos: null, semPreco: true }])).toEqual({ centavos: 100, semPreco: true });
  });
});

describe('valorDaGrade (a página do produto)', () => {
  const texto = { principal: { tipo: 'texto' as const } };

  it('soma quantidade × preço do tamanho por célula, ignorando a cor, e marca o que ficou sem preço', () => {
    const precos = { 'n-02': 780, 'n-03': 820 };
    expect(valorDaGrade(texto, { 'n-02|preto': 10, 'n-02|azul': 5, 'n-03|preto': 1 }, precos)).toEqual({ centavos: 15 * 780 + 820, semPreco: false });
    expect(valorDaGrade(texto, { 'n-02|preto': 2, 'n-04|preto': 3 }, precos)).toEqual({ centavos: 1560, semPreco: true });
    expect(valorDaGrade(texto, { 'n-04|preto': 3 }, precos)).toEqual({ centavos: null, semPreco: true });
    expect(valorDaGrade(texto, {}, precos)).toEqual({ centavos: null, semPreco: false });
  });

  it('sem eixos e com o eixo principal de cor, o preço é um só', () => {
    expect(valorDaGrade({ principal: null }, { _: 6 }, { _: 8900 })).toEqual({ centavos: 53400, semPreco: false });
    expect(valorDaGrade({ principal: { tipo: 'cor' } }, { preto: 2, azul: 3, sortidas: 5 }, { _: 1000 })).toEqual({ centavos: 10000, semPreco: false });
  });
});
````

- [ ] **Passo 2: rode e veja falhar**

```bash
npx vitest run src/lib/texto/reais.test.ts src/lib/pedido/valores.test.ts
```

Esperado: `Test Files  2 failed (2)` (nenhum teste chega a rodar), com `Cannot find module './reais'` e `'./valores'`.

- [ ] **Passo 3: implemente**

Crie `src/lib/texto/reais.ts`:

````ts
/**
 * 78000 → "R$ 780,00"; 123456 → "R$ 1.234,56". É a mesma conta de `formatarReais` do painel (`lib/precos/dinheiro.ts`) com o
 * "R$" na frente, escrita aqui porque o site não pode importar nada de `lib/precos/` (a guarda de isolamento dos preços).
 */
export function reaisComSimbolo(centavos: number): string {
  const reais = Math.floor(centavos / 100);
  const fracao = String(centavos % 100).padStart(2, '0');
  return `R$ ${String(reais).replace(/\B(?=(\d{3})+(?!\d))/g, '.')},${fracao}`;
}
````

Crie `src/lib/pedido/valores.ts`:

````ts
import type { PrecosDoCliente } from '../api/tipos';
import { CHAVE_SEM_EIXOS } from '../grade/celulas';
import type { Quantidades } from '../grade/quantidades';
import { reaisComSimbolo } from '../texto/reais';
import type { LinhaResumo, ResumoItem } from './resumo';

/**
 * Os valores do pedido de quem entrou (spec da fase 8, §7.7). Contas em centavos inteiros e funções puras: servem à página do
 * produto, à do pedido e à mensagem do WhatsApp, e a 8c as usa de novo no servidor para gravar o histórico.
 */

/** Os preços de um produto: `{ <id do valor do eixo principal, ou "_">: centavos }`. */
export type PrecosDoProduto = Readonly<Record<string, number>>;

/** Só o que decide a chave do preço: o tipo do eixo principal. */
type EixoPrincipal = { tipo: 'texto' | 'cor' } | null;

/**
 * Um preço por valor do eixo principal de texto (tamanho, cinta…). Sem eixos, ou com o principal de cor, o produto tem um preço
 * só (`_`): a cor nunca muda o preço, e as "Sortidas" usam o preço do tamanho da linha.
 */
export function chaveDoPreco(principal: EixoPrincipal, idDoPrincipal: string): string {
  return principal?.tipo === 'texto' ? idDoPrincipal : CHAVE_SEM_EIXOS;
}

/** O preço unitário em centavos, ou `null` para "sob consulta". */
export function precoDoValor(principal: EixoPrincipal, idDoPrincipal: string, precos: PrecosDoProduto | undefined): number | null {
  const chave = chaveDoPreco(principal, idDoPrincipal);
  const centavos = precos && Object.hasOwn(precos, chave) ? precos[chave] : undefined;
  return typeof centavos === 'number' && Number.isInteger(centavos) && centavos > 0 ? centavos : null;
}

/** A soma dos itens que têm preço (`null` se nenhum tem) e se algum item ficou "sob consulta". */
export type Total = { centavos: number | null; semPreco: boolean };

export function somar(totais: readonly Total[]): Total {
  const comPreco = totais.filter((t) => t.centavos !== null);
  return {
    centavos: comPreco.length > 0 ? comPreco.reduce((soma, t) => soma + (t.centavos ?? 0), 0) : null,
    semPreco: totais.some((t) => t.semPreco),
  };
}

/** "R$ 310,40", "R$ 144,00 + itens sob consulta" ou "sob consulta" (quando nenhum item tem preço). */
export function textoDoTotal(total: Total): string {
  if (total.centavos === null) return total.semPreco ? 'sob consulta' : reaisComSimbolo(0);
  return total.semPreco ? `${reaisComSimbolo(total.centavos)} + itens sob consulta` : reaisComSimbolo(total.centavos);
}

/** O total de uma grade na página do produto: `quantidades` por chave de célula ("n-02|preto", "n-02", "_"). */
export function valorDaGrade(visao: { principal: EixoPrincipal }, quantidades: Quantidades, precos: PrecosDoProduto | undefined): Total {
  const itens = Object.entries(quantidades)
    .filter(([, quantidade]) => quantidade > 0)
    .map(([chave, quantidade]): Total => {
      const unitario = precoDoValor(visao.principal, chave.split('|')[0], precos);
      return { centavos: unitario === null ? null : unitario * quantidade, semPreco: unitario === null };
    });
  return somar(itens);
}

export type LinhaValorizada = { linha: LinhaResumo; unitario: number | null; valor: number | null };
export type ItemValorizado = { resumo: ResumoItem; linhas: LinhaValorizada[]; total: Total };

/** As linhas de um item do pedido com o preço unitário e o valor de cada uma (quantidade × preço). */
export function valorizarItem(resumo: ResumoItem, precos: PrecosDoProduto | undefined): ItemValorizado {
  const linhas = resumo.linhas.map((linha): LinhaValorizada => {
    const unitario = precoDoValor(resumo.produto.principal, linha.chave, precos);
    return { linha, unitario, valor: unitario === null ? null : unitario * linha.quantidade };
  });
  return { resumo, linhas, total: somar(linhas.map((l) => ({ centavos: l.valor, semPreco: l.valor === null }))) };
}

export function valorizarPedido(itens: readonly ResumoItem[], precos: PrecosDoCliente): { itens: ItemValorizado[]; total: Total } {
  const valorizados = itens.map((item) => valorizarItem(item, Object.hasOwn(precos, item.produto.id) ? precos[item.produto.id] : undefined));
  return { itens: valorizados, total: somar(valorizados.map((v) => v.total)) };
}

/**
 * "15 × R$ 9,60 = R$ 144,00" na página do pedido; "15 un. × R$ 9,60 = R$ 144,00" na mensagem. Sem preço: "15 un. · preço sob
 * consulta".
 */
export function textoDaConta(linha: LinhaValorizada, comUn: boolean): string {
  const { quantidade } = linha.linha;
  if (linha.unitario === null || linha.valor === null) return `${quantidade} un. · preço sob consulta`;
  return `${quantidade}${comUn ? ' un.' : ''} × ${reaisComSimbolo(linha.unitario)} = ${reaisComSimbolo(linha.valor)}`;
}
````

Aplique com `git apply`:

````diff
diff --git a/src/lib/pedido/resumo.ts b/src/lib/pedido/resumo.ts
index aa0156c..e7086bd 100644
--- a/src/lib/pedido/resumo.ts
+++ b/src/lib/pedido/resumo.ts
@@ -3,8 +3,8 @@ import { CHAVE_SEM_EIXOS, chaveCelula } from '../grade/celulas';
 import type { ItemPedido, Pedido } from './pedido';
 
 export type CelulaResumo = { rotulo: string; quantidade: number };
-/** Uma linha do item no pedido e na mensagem: um valor principal, ou "Quantidade" sem eixos. */
-export type LinhaResumo = { rotulo: string; ref: string | null; celulas: CelulaResumo[]; quantidade: number };
+/** Uma linha do item no pedido e na mensagem: um valor principal (`chave` é o id dele), ou "Quantidade" sem eixos (`chave` "_"). */
+export type LinhaResumo = { chave: string; rotulo: string; ref: string | null; celulas: CelulaResumo[]; quantidade: number };
 export type ResumoItem = { produto: ProdutoIndice; linhas: LinhaResumo[]; total: number; semEixos: boolean };
 
 /** As células preenchidas de um item, na ordem dos eixos (spec §8.7). Null se nenhuma célula vale. */
@@ -15,19 +15,19 @@ export function resumirItem(item: ItemPedido, produto: ProdutoIndice): ResumoIte
   const linhas: LinhaResumo[] = [];
   if (!principal) {
     const n = quantidade(CHAVE_SEM_EIXOS);
-    if (n > 0) linhas.push({ rotulo: 'Quantidade', ref: null, celulas: [], quantidade: n });
+    if (n > 0) linhas.push({ chave: CHAVE_SEM_EIXOS, rotulo: 'Quantidade', ref: null, celulas: [], quantidade: n });
   } else {
     for (const p of principal.valores) {
       if (!secundario) {
         const n = quantidade(chaveCelula(p.id, null));
-        if (n > 0) linhas.push({ rotulo: p.rotulo, ref: p.ref, celulas: [], quantidade: n });
+        if (n > 0) linhas.push({ chave: p.id, rotulo: p.rotulo, ref: p.ref, celulas: [], quantidade: n });
         continue;
       }
       const celulas = secundario.valores
         .map((s) => ({ rotulo: s.rotulo, quantidade: quantidade(chaveCelula(p.id, s.id)) }))
         .filter((c) => c.quantidade > 0);
       if (celulas.length > 0) {
-        linhas.push({ rotulo: p.rotulo, ref: p.ref, celulas, quantidade: celulas.reduce((total, c) => total + c.quantidade, 0) });
+        linhas.push({ chave: p.id, rotulo: p.rotulo, ref: p.ref, celulas, quantidade: celulas.reduce((total, c) => total + c.quantidade, 0) });
       }
     }
   }
````

- [ ] **Passo 4: rode e veja passar**

```bash
npx tsc --noEmit
npx vitest run src/lib/texto/reais.test.ts src/lib/pedido/valores.test.ts
npx vitest run
```

Esperado: `tsc` sem saída; `Test Files  2 passed (2)` e `Tests  12 passed (12)`; na suíte inteira, `Test Files  199 passed (199)` e `Tests  1868 passed (1868)`.

- [ ] **Passo 5: commit**

```bash
git add -A
git commit -m "feat: as contas do pedido de quem entrou (preço por tamanho, valor das linhas, total e \"sob consulta\")"
```

---

### Task 4: a mensagem do WhatsApp com os valores

`montarMensagemDoCliente` monta a mensagem de quem entrou, sem tocar na de quem não entrou (`montarMensagem` fica como está):
- os **dados da conta** no lugar do formulário: "Loja: razão social (nome fantasia) · CNPJ …" e "Cidade: … · Contato: …" (o endereço não vai);
- o **valor de cada linha**: com cores, a conta vem numa linha só dela, recuada; sem cores, vem no fim da própria linha ("Couro (Ref. 1690): 6 un. × R$ 89,00 = R$ 534,00");
- o **subtotal** de cada produto (menos sem eixos, como a mensagem de hoje) e o **total** em reais;
- **"preço sob consulta"** na linha sem preço e "+ itens sob consulta" no total;
- as observações, se houver. Nunca diz a categoria.

**Arquivos:**
- Modificar: `src/lib/pedido/mensagem.ts`, `src/lib/pedido/resumo.ts`
- Testes: modificar `src/lib/pedido/mensagem.test.ts`

**Interfaces:**
- Consome: `ItemValorizado`, `Total`, `textoDaConta`, `textoDoTotal` (Task 3); `DadosDoCliente` (8b1); `dataHora`, `formatarCnpj`, `textoLinha`.
- Produz: `montarMensagemDoCliente(dados)`, `DadosMensagemDoCliente` e `cabecaDaLinha(linha)` (`resumo.ts`).

- [ ] **Passo 1: escreva os testes**

Aplique com `git apply`:

````diff
diff --git a/src/lib/pedido/mensagem.test.ts b/src/lib/pedido/mensagem.test.ts
index 729bea1..806969f 100644
--- a/src/lib/pedido/mensagem.test.ts
+++ b/src/lib/pedido/mensagem.test.ts
@@ -1,10 +1,12 @@
 import { describe, expect, it } from 'vitest';
+import type { PrecosDoCliente } from '../api/tipos';
 import { conteudoExemplo } from '../conteudo/exemplo';
 import { gerarCatalogo } from '../conteudo/indice';
 import { lojistaVazio, type DadosLojista } from './lojista';
-import { dataHora, montarMensagem } from './mensagem';
+import { dataHora, montarMensagem, montarMensagemDoCliente } from './mensagem';
 import { pedidoVazio, type ItemPedido, type Pedido } from './pedido';
 import { resumirPedido, textoLinha } from './resumo';
+import { valorizarPedido } from './valores';
 import { cabeNoLink, LIMITE_MENSAGEM_WHATSAPP, linkWhatsApp } from './whatsapp';
 
 /** Catálogo de exemplo com as três formas: cinto sem eixos, bainha com um eixo e coleira com dois. */
@@ -151,3 +153,57 @@ describe('WhatsApp', () => {
     expect(cabeNoLink('a'.repeat(3001))).toBe(false);
   });
 });
+
+describe('montarMensagemDoCliente', () => {
+  const conta = { razaoSocial: 'Pet Shop Exemplo Ltda', nomeFantasia: 'Pet Exemplo', cnpj: '11222333000181', cidade: 'Chapecó', uf: 'SC', contato: 'Maria Souza' };
+  // O Nº 04 da coleira fica sem preço.
+  const precos: PrecosDoCliente = { 'coleira-teste': { 'n-03': 820 }, 'cinto-teste': { _: 8900 }, 'bainha-teste': { '10': 1500, '12': 1800 } };
+  const mensagem = (itens: ItemPedido[], tabela = precos, extras: Partial<Parameters<typeof montarMensagemDoCliente>[0]> = {}) => {
+    const valorizado = valorizarPedido(resumirPedido(comItens(...itens), produtos()), tabela);
+    return montarMensagemDoCliente({ nomeLoja: 'Pacce Coleiras', conta, observacoes: 'entregar junto com o pedido anterior', itens: valorizado.itens, total: valorizado.total, agora, ...extras });
+  };
+
+  it('traz os dados da conta, o valor de cada linha, o subtotal de cada produto e o total em reais', () => {
+    const sortidas: ItemPedido = { produtoId: 'coleira-teste', nome: 'Coleira Teste', quantidades: { 'n-03|sortidas': 20, 'n-03|preto': 10 } };
+    expect(mensagem([sortidas, cinto, bainha])).toBe(
+      [
+        '*PEDIDO · Pacce Coleiras*',
+        'Gerado em 01/10/2026 14:32 pelo catálogo online',
+        'Loja: Pet Shop Exemplo Ltda (Pet Exemplo) · CNPJ 11.222.333/0001-81',
+        'Cidade: Chapecó/SC · Contato: Maria Souza',
+        '',
+        '*1) Coleira Teste*',
+        'Nº 03 (Ref. 1594): Preto 10 · Sortidas 20',
+        '  30 un. × R$ 8,20 = R$ 246,00',
+        'Subtotal: 30 un. · R$ 246,00',
+        '',
+        '*2) Cinto Teste* (Ref. 1727)',
+        'Quantidade: 6 un. × R$ 89,00 = R$ 534,00',
+        '',
+        '*3) Bainha Teste* (Ref. 23)',
+        '10": 4 un. × R$ 15,00 = R$ 60,00',
+        '12" (Ref. 2312): 2 un. × R$ 18,00 = R$ 36,00',
+        'Subtotal: 6 un. · R$ 96,00',
+        '',
+        '*Total: 42 un. em 3 produtos · R$ 876,00*',
+        'Obs.: entregar junto com o pedido anterior',
+      ].join('\n'),
+    );
+  });
+
+  it('item sem preço diz "preço sob consulta", e o total "+ itens sob consulta"', () => {
+    const texto = mensagem([coleira, cinto]);
+    expect(texto).toContain(
+      ['Nº 03 (Ref. 1594): Preto 10 · Azul 5', '  15 un. × R$ 8,20 = R$ 123,00', 'Nº 04 (Ref. 1595): Azul 6', '  6 un. · preço sob consulta', 'Subtotal: 21 un. · R$ 123,00 + itens sob consulta'].join('\n'),
+    );
+    expect(texto).toContain('*Total: 27 un. em 2 produtos · R$ 657,00 + itens sob consulta*');
+    expect(mensagem([coleira], {})).toContain('*Total: 21 un. em 1 produto · sob consulta*');
+    expect(mensagem([bainha], { 'bainha-teste': { '10': 1500 } })).toContain('12" (Ref. 2312): 2 un. · preço sob consulta');
+  });
+
+  it('sem nome fantasia, CNPJ e observações, essas partes não aparecem; nunca diz a categoria', () => {
+    const texto = mensagem([cinto], precos, { conta: { ...conta, nomeFantasia: ' ', cnpj: '' }, observacoes: '  ' });
+    expect(texto).toContain('Loja: Pet Shop Exemplo Ltda\n');
+    expect(texto).not.toMatch(/CNPJ|Obs\.|lojista|atacado|categoria/i);
+  });
+});
````

- [ ] **Passo 2: rode e veja falhar**

```bash
npx vitest run src/lib/pedido/mensagem.test.ts
```

Esperado: `Test Files  1 failed (1)` e `Tests  3 failed | 11 passed (14)`, porque `montarMensagemDoCliente` ainda não existe.

- [ ] **Passo 3: implemente**

Aplique com `git apply`:

````diff
diff --git a/src/lib/pedido/resumo.ts b/src/lib/pedido/resumo.ts
index e7086bd..4cef8f3 100644
--- a/src/lib/pedido/resumo.ts
+++ b/src/lib/pedido/resumo.ts
@@ -45,9 +45,14 @@ export function resumirPedido(pedido: Pedido, produtos: readonly ProdutoIndice[]
   });
 }
 
+/** "Nº 05 (Ref. 1596)", "Nº 08" ou "Quantidade": o começo da linha, antes dos dois pontos. */
+export function cabecaDaLinha(linha: LinhaResumo): string {
+  return linha.ref ? `${linha.rotulo} (Ref. ${linha.ref})` : linha.rotulo;
+}
+
 /** "Nº 05 (Ref. 1596): Preto 10 · Vermelho 5", "Nº 08: 4 un." ou "Quantidade: 6 un." */
 export function textoLinha(linha: LinhaResumo): string {
-  const cabeca = linha.ref ? `${linha.rotulo} (Ref. ${linha.ref})` : linha.rotulo;
+  const cabeca = cabecaDaLinha(linha);
   const corpo =
     linha.celulas.length > 0 ? linha.celulas.map((c) => `${c.rotulo} ${c.quantidade}`).join(' · ') : `${linha.quantidade} un.`;
   return `${cabeca}: ${corpo}`;
````

````diff
diff --git a/src/lib/pedido/mensagem.ts b/src/lib/pedido/mensagem.ts
index c2e6754..21bb670 100644
--- a/src/lib/pedido/mensagem.ts
+++ b/src/lib/pedido/mensagem.ts
@@ -1,7 +1,9 @@
+import type { DadosDoCliente } from '../clientes/dados';
 import { plural } from '../texto/plural';
 import { formatarCnpj } from './cnpj';
 import type { DadosLojista } from './lojista';
-import { textoLinha, type ResumoItem } from './resumo';
+import { cabecaDaLinha, textoLinha, type ResumoItem } from './resumo';
+import { textoDaConta, textoDoTotal, type ItemValorizado, type Total } from './valores';
 
 export type DadosMensagem = { nomeLoja: string; lojista: DadosLojista; itens: readonly ResumoItem[]; agora: Date };
 
@@ -32,3 +34,44 @@ export function montarMensagem({ nomeLoja, lojista, itens, agora }: DadosMensage
   if (observacoes) linhas.push(`Obs.: ${observacoes}`);
   return linhas.join('\n');
 }
+
+export type DadosMensagemDoCliente = {
+  nomeLoja: string;
+  /** Os dados da conta de quem entrou: razão social, nome fantasia, CNPJ, cidade, UF e contato (o endereço não vai). */
+  conta: Pick<DadosDoCliente, 'razaoSocial' | 'nomeFantasia' | 'cnpj' | 'cidade' | 'uf' | 'contato'>;
+  observacoes: string;
+  itens: readonly ItemValorizado[];
+  total: Total;
+  agora: Date;
+};
+
+/**
+ * Mensagem do pedido de quem entrou (spec da fase 8, §7.7): a de `montarMensagem`, com os dados da conta no lugar do formulário
+ * e os valores de cada linha, o subtotal de cada produto e o total em reais. Item sem preço diz "preço sob consulta", e o total
+ * "+ itens sob consulta". Nunca diz a categoria.
+ */
+export function montarMensagemDoCliente({ nomeLoja, conta, observacoes, itens, total, agora }: DadosMensagemDoCliente): string {
+  const fantasia = conta.nomeFantasia.trim() ? ` (${conta.nomeFantasia.trim()})` : '';
+  const cnpj = conta.cnpj.trim() ? ` · CNPJ ${formatarCnpj(conta.cnpj)}` : '';
+  const linhas = [
+    `*PEDIDO · ${nomeLoja}*`,
+    `Gerado em ${dataHora(agora)} pelo catálogo online`,
+    `Loja: ${conta.razaoSocial.trim()}${fantasia}${cnpj}`,
+    `Cidade: ${conta.cidade.trim()}/${conta.uf} · Contato: ${conta.contato.trim()}`,
+  ];
+  itens.forEach(({ resumo, linhas: valorizadas, total: subtotal }, i) => {
+    const ref = resumo.produto.ref ? ` (Ref. ${resumo.produto.ref})` : '';
+    linhas.push('', `*${i + 1}) ${resumo.produto.nome}*${ref}`);
+    for (const valorizada of valorizadas) {
+      // Com cores, a conta vem numa linha só dela, recuada; sem cores, vem no fim da própria linha ("Couro (Ref. 1690): 6 un. × …").
+      if (valorizada.linha.celulas.length > 0) linhas.push(textoLinha(valorizada.linha), `  ${textoDaConta(valorizada, true)}`);
+      else linhas.push(`${cabecaDaLinha(valorizada.linha)}: ${textoDaConta(valorizada, true)}`);
+    }
+    if (!resumo.semEixos) linhas.push(`Subtotal: ${resumo.total} un. · ${textoDoTotal(subtotal)}`);
+  });
+  const unidades = itens.reduce((soma, item) => soma + item.resumo.total, 0);
+  linhas.push('', `*Total: ${unidades} un. em ${itens.length} ${plural(itens.length, 'produto', 'produtos')} · ${textoDoTotal(total)}*`);
+  const texto = observacoes.trim();
+  if (texto) linhas.push(`Obs.: ${texto}`);
+  return linhas.join('\n');
+}
````

- [ ] **Passo 4: rode e veja passar**

```bash
npx tsc --noEmit
npx vitest run src/lib/pedido/mensagem.test.ts
npx vitest run
```

Esperado: `tsc` sem saída; `Test Files  1 passed (1)` e `Tests  14 passed (14)`; na suíte inteira, `Test Files  199 passed (199)` e `Tests  1871 passed (1871)`.

- [ ] **Passo 5: commit**

```bash
git add -A
git commit -m "feat: a mensagem do WhatsApp de quem entrou traz os dados da conta e os valores, com \"sob consulta\""
```

---

### Task 5: os preços na página do produto

Para quem entrou, a grade do produto ganha os valores. Para quem não entrou, ela fica exatamente como hoje:
- **Planilha (computador):** a coluna "Preço un." depois de "Medida" e a coluna "Valor" depois de "Total", com o total em reais no rodapé.
- **Sanfona (celular) e lista de um eixo:** o preço ao lado da medida e da ref ("1,5 × 33 cm · Ref. 1593 · R$ 7,80/un.").
- **Sem eixos:** o preço junto da quantidade.
- **Barra fixa:** "Total desta grade: 31 un. · R$ 310,40", ou "R$ 144,00 + itens sob consulta".
- **Tamanho sem preço:** "sob consulta".
- **Enquanto os preços chegam,** "Carregando os seus preços…"; **se não chegam,** um aviso com "Tentar de novo", e a grade segue sem valores.
- **Os preços não entram no pedido guardado no navegador:** `salvarItem` grava só as quantidades.

**Arquivos:**
- Criar: `src/componentes/clientes/AvisoDosPrecos.tsx`, `src/componentes/grade/PrecoUnitario.tsx`
- Modificar: `src/componentes/grade/GradePedido.tsx`, `BarraGrade.tsx`, `ListaUmEixo.tsx`, `PlanilhaGrade.tsx`, `SanfonaGrade.tsx`
- Testes: modificar `src/componentes/grade/GradePedido.test.tsx`, `ListaUmEixo.test.tsx`, `SanfonaGrade.test.tsx`

**Interfaces:**
- Consome: `useAreaDoCliente`, `armazemDaArea` (Task 2); `precoDoValor`, `valorDaGrade`, `textoDoTotal`, `PrecosDoProduto` (Task 3); `reaisComSimbolo`.
- Produz:
  - a propriedade opcional `precos?: PrecosDoProduto` nas quatro formas da grade, e `valor?: string | null` em `BarraGrade`;
  - `PrecoUnitario({ centavos })` e `AvisoDosPrecos({ area, aoTentar, className? })`.

- [ ] **Passo 1: escreva os testes**

No `GradePedido.test.tsx`, o que a página sabe de quem entrou (`useAreaDoCliente`) é trocado por um `vi.mock` que devolve a situação que cada teste quer: anônimo, carregando, erro ou pronto com preços. Os outros dois testam as listas direto, com a propriedade `precos`. Aplique com `git apply`:

````diff
diff --git a/src/componentes/grade/GradePedido.test.tsx b/src/componentes/grade/GradePedido.test.tsx
index 13c5142..2c0f877 100644
--- a/src/componentes/grade/GradePedido.test.tsx
+++ b/src/componentes/grade/GradePedido.test.tsx
@@ -1,6 +1,9 @@
 // @vitest-environment jsdom
 import { act, fireEvent, render, screen, within } from '@testing-library/react';
 import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
+import type { PrecosDoCliente } from '@/lib/api/tipos';
+import { armazemDaArea, type AreaDoCliente } from '@/lib/clientes/area-na-memoria';
+import { CLIENTE_VALIDO } from '@/lib/clientes/teste-clientes';
 import { definirLarguraDaJanela } from '@/componentes/comum/teste-janela';
 import { conteudoExemplo } from '@/lib/conteudo/exemplo';
 import { visaoDaGrade } from '@/lib/grade/visao';
@@ -9,6 +12,15 @@ import { salvarItem } from '@/lib/pedido/pedido';
 import { ouvirVariante } from '@/componentes/produto/canalDaVariante';
 import { GradePedido } from './GradePedido';
 
+// O que a página sabe de quem entrou vem da memória da página; aqui cada teste diz qual é a situação.
+const { area } = vi.hoisted(() => ({ area: { atual: { estado: 'anonimo' } as AreaDoCliente } }));
+vi.mock('@/componentes/clientes/useAreaDoCliente', () => ({ useAreaDoCliente: () => area.atual }));
+const pronto = (precos: PrecosDoCliente): AreaDoCliente => ({
+  estado: 'pronto',
+  precos,
+  conta: { nome: 'Boa Vista Agro', dados: CLIENTE_VALIDO, alteradoEm: '2026-10-02T15:00:00.000Z' },
+});
+
 const { cores, produtos } = conteudoExemplo();
 const cinto = visaoDaGrade(produtos.find((p) => p.id === 'cinto-teste')!, cores);
 // Nº 02, 03 e 04 × Preto e Azul; "Nº 02, Azul" é indisponível.
@@ -21,6 +33,7 @@ const noPedido = () => armazemPedido.obter().itens;
 
 describe('GradePedido', () => {
   beforeEach(() => {
+    area.atual = { estado: 'anonimo' };
     localStorage.clear();
     armazemPedido.esquecer();
     definirLarguraDaJanela(1024);
@@ -137,3 +150,91 @@ describe('GradePedido', () => {
     expect(pedidos).toEqual(['n-03', 'n-04']);
   });
 });
+
+describe('GradePedido para quem entrou (preços)', () => {
+  const precos = { 'coleira-teste': { 'n-02': 780, 'n-03': 820 }, 'cinto-teste': { _: 8900 } };
+  const linhaDe = (rotulo: string) => screen.getByRole('rowheader', { name: rotulo }).closest('tr')!;
+  const barra = () => screen.getByText(/Total desta grade:/);
+
+  beforeEach(() => {
+    localStorage.clear();
+    armazemPedido.esquecer();
+    definirLarguraDaJanela(1024);
+    area.atual = pronto(precos);
+  });
+  afterEach(() => vi.restoreAllMocks());
+
+  it('planilha: as colunas "Preço un." e "Valor", "sob consulta" no tamanho sem preço, e o valor na barra', () => {
+    render(<GradePedido visao={coleira} refDestacada={null} />);
+    expect(screen.getAllByRole('columnheader').map((th) => th.textContent)).toEqual(['Tamanho', 'Medida', 'Preço un.', 'Preto', 'Azul', 'Sortidas', 'Total', 'Valor']);
+    expect(within(linhaDe('Nº 02')).getByText('R$ 7,80')).toBeInTheDocument();
+    expect(within(linhaDe('Nº 03')).getByText('R$ 8,20')).toBeInTheDocument();
+    expect(within(linhaDe('Nº 04')).getByText('sob consulta')).toBeInTheDocument();
+    expect(barra()).toHaveTextContent('Total desta grade: 0 un.');
+    digitar('Nº 02, Preto', '10');
+    digitar('Nº 03, Azul', '5');
+    expect(within(linhaDe('Nº 02')).getByText('R$ 78,00')).toBeInTheDocument();
+    expect(within(linhaDe('Nº 03')).getByText('R$ 41,00')).toBeInTheDocument();
+    expect(barra()).toHaveTextContent('Total desta grade: 15 un. · R$ 119,00');
+    digitar('Nº 04, Preto', '3');
+    expect(within(linhaDe('Nº 04')).getAllByText('sob consulta')).toHaveLength(2);
+    expect(barra()).toHaveTextContent('Total desta grade: 18 un. · R$ 119,00 + itens sob consulta');
+    expect(screen.getByRole('table').querySelector('tfoot')).toHaveTextContent('R$ 119,00 + itens sob consulta');
+  });
+
+  it('o preço nunca vai para o pedido guardado no navegador', () => {
+    render(<GradePedido visao={coleira} refDestacada={null} />);
+    digitar('Nº 02, Preto', '10');
+    fireEvent.click(botao('Adicionar ao pedido (10 un.)'));
+    expect(noPedido()).toEqual([{ produtoId: 'coleira-teste', nome: 'Coleira Teste', quantidades: { 'n-02|preto': 10 } }]);
+    expect(localStorage.getItem('ra-pedido-v1')).not.toMatch(/780|R\$|centavos|preco/i);
+  });
+
+  it('sanfona: o preço fica ao lado da medida de cada tamanho', () => {
+    definirLarguraDaJanela(600);
+    render(<GradePedido visao={coleira} refDestacada={null} />);
+    expect(screen.queryByRole('table')).toBeNull();
+    expect(screen.getAllByText('R$ 7,80/un.').length).toBeGreaterThan(0);
+    expect(screen.getAllByText('R$ 8,20/un.').length).toBeGreaterThan(0);
+    expect(screen.getAllByText('sob consulta').length).toBeGreaterThan(0);
+    digitar('Nº 03, Preto', '4');
+    expect(barra()).toHaveTextContent('Total desta grade: 4 un. · R$ 32,80');
+  });
+
+  it('sem eixos: o preço fica junto da quantidade, e o total vai na barra', () => {
+    render(<GradePedido visao={cinto} refDestacada={null} />);
+    expect(screen.getByText('R$ 89,00/un.')).toBeInTheDocument();
+    digitar('Quantidade', '6');
+    expect(barra()).toHaveTextContent('Total desta grade: 6 un. · R$ 534,00');
+  });
+
+  it('produto que a loja ainda não precificou fica todo "sob consulta"', () => {
+    area.atual = pronto({});
+    render(<GradePedido visao={cinto} refDestacada={null} />);
+    expect(screen.getByText('sob consulta')).toBeInTheDocument();
+    digitar('Quantidade', '6');
+    expect(barra()).toHaveTextContent('Total desta grade: 6 un. · sob consulta');
+  });
+
+  it('enquanto os preços chegam ou se não chegaram, a página diz, e segue sem valores', () => {
+    area.atual = { estado: 'carregando' };
+    const { rerender } = render(<GradePedido visao={cinto} refDestacada={null} />);
+    expect(screen.getByText('Carregando os seus preços…')).toBeInTheDocument();
+    area.atual = { estado: 'erro' };
+    const recarregar = vi.spyOn(armazemDaArea, 'recarregar').mockResolvedValue();
+    rerender(<GradePedido visao={cinto} refDestacada={null} />);
+    expect(screen.getByRole('alert')).toHaveTextContent('Não foi possível carregar os seus preços.');
+    fireEvent.click(botao('Tentar de novo'));
+    expect(recarregar).toHaveBeenCalledOnce();
+    expect(document.body.textContent).not.toContain('R$');
+  });
+
+  it('o visitante anônimo não vê preço nenhum: nem coluna, nem "sob consulta", nem R$', () => {
+    area.atual = { estado: 'anonimo' };
+    render(<GradePedido visao={coleira} refDestacada={null} />);
+    expect(screen.getAllByRole('columnheader').map((th) => th.textContent)).toEqual(['Tamanho', 'Medida', 'Preto', 'Azul', 'Sortidas', 'Total']);
+    digitar('Nº 03, Azul', '5');
+    expect(document.body.textContent).not.toMatch(/R\$|sob consulta/);
+    expect(barra()).toHaveTextContent(/^Total desta grade: 5 un\.$/);
+  });
+});
````

````diff
diff --git a/src/componentes/grade/ListaUmEixo.test.tsx b/src/componentes/grade/ListaUmEixo.test.tsx
index 9a8c600..54b7edd 100644
--- a/src/componentes/grade/ListaUmEixo.test.tsx
+++ b/src/componentes/grade/ListaUmEixo.test.tsx
@@ -13,17 +13,31 @@ grade.indisponiveis = [];
 grade.principal!.valores[2] = { id: 'n-04', rotulo: 'Nº 04' }; // sem medida e sem ref
 const visao = visaoDaGrade(produtoExemplo({ grade }), conteudoExemplo().cores);
 
-function Lista({ refDestacada = null }: { refDestacada?: string | null }) {
+function Lista({ refDestacada = null, precos }: { refDestacada?: string | null; precos?: Record<string, number> }) {
   const [quantidades, setQuantidades] = useState<Quantidades>({});
   return (
     <>
-      <ListaUmEixo visao={visao} quantidades={quantidades} refDestacada={refDestacada} aoMudar={setQuantidades} />
+      <ListaUmEixo visao={visao} quantidades={quantidades} refDestacada={refDestacada} aoMudar={setQuantidades} precos={precos} />
       <output>{JSON.stringify(quantidades)}</output>
     </>
   );
 }
 
 describe('ListaUmEixo', () => {
+  it('para quem entrou, o preço fica ao lado da medida e da ref, e o tamanho sem preço diz "sob consulta"', () => {
+    render(<Lista precos={{ 'n-02': 780, 'n-03': 820 }} />);
+    const itens = within(screen.getByRole('list', { name: 'Tamanho' })).getAllByRole('listitem');
+    expect(itens[0]).toHaveTextContent('1,5 × 33 cm · Ref. 1593 · R$ 7,80/un.');
+    expect(itens[1]).toHaveTextContent('R$ 8,20/un.');
+    // O Nº 04 não tem medida nem ref nem preço: só "sob consulta".
+    expect(itens[2]).toHaveTextContent('Nº 04sob consulta');
+  });
+
+  it('sem os preços (visitante anônimo), nada de R$ nem "sob consulta"', () => {
+    render(<Lista />);
+    expect(document.body.textContent).not.toMatch(/R\$|sob consulta/);
+  });
+
   it('lista os valores com medida e ref, com um controle por valor', () => {
     render(<Lista />);
     const lista = screen.getByRole('list', { name: 'Tamanho' });
````

````diff
diff --git a/src/componentes/grade/SanfonaGrade.test.tsx b/src/componentes/grade/SanfonaGrade.test.tsx
index 1a72bf1..b314eec 100644
--- a/src/componentes/grade/SanfonaGrade.test.tsx
+++ b/src/componentes/grade/SanfonaGrade.test.tsx
@@ -10,15 +10,29 @@ import { SanfonaGrade } from './SanfonaGrade';
 // Nº 02, 03 e 04 × Preto, Azul e as Sortidas; "Nº 02, Azul" é indisponível.
 const visao = visaoDaGrade(produtoExemplo({ grade: gradeTamanhoCor() }), conteudoExemplo().cores);
 
-function Sanfona({ inicial = {}, refDestacada = null }: { inicial?: Quantidades; refDestacada?: string | null }) {
+function Sanfona({ inicial = {}, refDestacada = null, precos }: { inicial?: Quantidades; refDestacada?: string | null; precos?: Record<string, number> }) {
   const [quantidades, setQuantidades] = useState(inicial);
-  return <SanfonaGrade visao={visao} quantidades={quantidades} refDestacada={refDestacada} aoMudar={setQuantidades} />;
+  return <SanfonaGrade visao={visao} quantidades={quantidades} refDestacada={refDestacada} aoMudar={setQuantidades} precos={precos} />;
 }
 
 const faixa = (cor: 'Preto' | 'Azul') => screen.getByRole('button', { name: new RegExp(`^${cor},`) });
 const painel = (cor: 'Preto' | 'Azul') => document.getElementById(faixa(cor).getAttribute('aria-controls')!)!;
 
 describe('SanfonaGrade', () => {
+  it('para quem entrou, o preço do tamanho aparece ao lado da medida em todas as faixas', () => {
+    render(<Sanfona precos={{ 'n-02': 780, 'n-03': 820 }} />);
+    expect(within(painel('Preto')).getByText('R$ 7,80/un.')).toBeInTheDocument();
+    expect(within(painel('Preto')).getByText('R$ 8,20/un.')).toBeInTheDocument();
+    expect(within(painel('Preto')).getByText('sob consulta')).toBeInTheDocument();
+    expect(within(painel('Azul')).getByText('R$ 8,20/un.')).toBeInTheDocument();
+    expect(painel('Preto').textContent).toContain('1,5 × 33 cm · R$ 7,80/un.');
+  });
+
+  it('sem os preços (visitante anônimo), nada de R$ nem "sob consulta"', () => {
+    render(<Sanfona />);
+    expect(document.body.textContent).not.toMatch(/R\$|sob consulta/);
+  });
+
   it('uma faixa por cor com o total ("—" sem itens); abre a primeira faixa com itens', () => {
     render(<Sanfona inicial={{ 'n-03|azul': 5, 'n-04|azul': 15 }} />);
     expect(faixa('Preto')).toHaveAccessibleName('Preto, sem itens');
````

- [ ] **Passo 2: rode e veja falhar**

```bash
npx vitest run src/componentes/grade
```

Esperado: `Test Files  3 failed (3)` e `Tests  7 failed | 26 passed (33)`. Os testes de preço falham porque as colunas e os textos ainda não existem, e os que já existiam continuam passando.

- [ ] **Passo 3: implemente**

Crie `src/componentes/grade/PrecoUnitario.tsx`:

````tsx
import { reaisComSimbolo } from '@/lib/texto/reais';

/** "R$ 9,60/un." (ou "sob consulta" quando o item não tem preço) para quem entrou: ao lado da medida de cada tamanho. */
export function PrecoUnitario({ centavos }: { centavos: number | null }) {
  if (centavos === null) return <span>sob consulta</span>;
  return <strong className="font-semibold text-marinho">{reaisComSimbolo(centavos)}/un.</strong>;
}
````

Crie `src/componentes/clientes/AvisoDosPrecos.tsx`:

````tsx
import type { AreaDoCliente } from '@/lib/clientes/area-na-memoria';

type Props = { area: AreaDoCliente; aoTentar: () => void; className?: string };

/**
 * O que a página diz a quem entrou enquanto os preços não chegam, ou quando não chegaram (spec da fase 8, §7.7). Quem não entrou
 * não vê nada, e com os preços na memória também não: a página só mostra os valores.
 */
export function AvisoDosPrecos({ area, aoTentar, className = '' }: Props) {
  if (area.estado === 'carregando') {
    return (
      <p role="status" className={`font-mono text-xs uppercase text-cinza ${className}`}>
        Carregando os seus preços…
      </p>
    );
  }
  if (area.estado === 'erro') {
    return (
      <div role="alert" className={`border-l-4 border-erro bg-white/70 px-3 py-2 text-sm ${className}`}>
        <p>Não foi possível carregar os seus preços. A página segue sem valores.</p>
        <button type="button" onClick={aoTentar} className="mt-1 inline-flex min-h-11 items-center font-semibold text-marinho underline">
          Tentar de novo
        </button>
      </div>
    );
  }
  return null;
}
````

Aplique com `git apply`:

````diff
diff --git a/src/componentes/grade/ListaUmEixo.tsx b/src/componentes/grade/ListaUmEixo.tsx
index a429807..8686a94 100644
--- a/src/componentes/grade/ListaUmEixo.tsx
+++ b/src/componentes/grade/ListaUmEixo.tsx
@@ -1,18 +1,22 @@
 import { chaveCelula } from '@/lib/grade/celulas';
+import { precoDoValor, type PrecosDoProduto } from '@/lib/pedido/valores';
 import { definirQuantidade, type Quantidades } from '@/lib/grade/quantidades';
 import type { VisaoGrade } from '@/lib/grade/visao';
 import { ControleQuantidade } from './ControleQuantidade';
 import { Miniatura } from './Miniatura';
+import { PrecoUnitario } from './PrecoUnitario';
 
 type Props = {
   visao: VisaoGrade;
   quantidades: Quantidades;
   refDestacada: string | null;
   aoMudar: (quantidades: Quantidades) => void;
+  /** Os preços de quem entrou; sem eles (visitante anônimo), a lista é a de sempre. */
+  precos?: PrecosDoProduto;
 };
 
 /** Grade com um eixo (spec §8.5): lista de valores com rótulo, medida, ref e "− campo +", e a miniatura da foto da variante. */
-export function ListaUmEixo({ visao, quantidades, refDestacada, aoMudar }: Props) {
+export function ListaUmEixo({ visao, quantidades, refDestacada, aoMudar, precos }: Props) {
   const { principal } = visao;
   if (!principal) return null;
   const comFotos = principal.valores.some((v) => v.foto);
@@ -32,7 +36,17 @@ export function ListaUmEixo({ visao, quantidades, refDestacada, aoMudar }: Props
             {/* Com a miniatura, o nome fica com pelo menos 8rem: no celular, os botões descem para a linha de baixo. */}
             <span className={`flex-1 ${comFotos ? 'min-w-32' : 'min-w-0'}`}>
               <span className="block text-sm font-bold text-marinho">{p.rotulo}</span>
-              {detalhes && <span className="block font-mono text-[11px] text-cinza [overflow-wrap:anywhere]">{detalhes}</span>}
+              {(detalhes || precos) && (
+                <span className="block font-mono text-[11px] text-cinza [overflow-wrap:anywhere]">
+                  {detalhes}
+                  {precos && (
+                    <>
+                      {detalhes ? ' · ' : ''}
+                      <PrecoUnitario centavos={precoDoValor(principal, p.id, precos)} />
+                    </>
+                  )}
+                </span>
+              )}
             </span>
             <div className="ml-auto">
               <ControleQuantidade
````

````diff
diff --git a/src/componentes/grade/SanfonaGrade.tsx b/src/componentes/grade/SanfonaGrade.tsx
index 2f85726..d9b316c 100644
--- a/src/componentes/grade/SanfonaGrade.tsx
+++ b/src/componentes/grade/SanfonaGrade.tsx
@@ -3,20 +3,24 @@
 import { useId, useState } from 'react';
 import { chaveCelula } from '@/lib/grade/celulas';
 import { definirQuantidade, totalDaColuna, type Quantidades } from '@/lib/grade/quantidades';
+import { precoDoValor, type PrecosDoProduto } from '@/lib/pedido/valores';
 import type { VisaoGrade } from '@/lib/grade/visao';
 import { Amostra } from './Amostra';
 import { ControleQuantidade } from './ControleQuantidade';
 import { Miniatura } from './Miniatura';
+import { PrecoUnitario } from './PrecoUnitario';
 
 type Props = {
   visao: VisaoGrade;
   quantidades: Quantidades;
   refDestacada: string | null;
   aoMudar: (quantidades: Quantidades) => void;
+  /** Os preços de quem entrou; sem eles (visitante anônimo), a sanfona é a de sempre. */
+  precos?: PrecosDoProduto;
 };
 
 /** Sanfona da grade com dois eixos (spec §8.5, tela < 900 px): uma faixa por valor secundário. */
-export function SanfonaGrade({ visao, quantidades, refDestacada, aoMudar }: Props) {
+export function SanfonaGrade({ visao, quantidades, refDestacada, aoMudar, precos }: Props) {
   const id = useId();
   // undefined: o lojista ainda não mexeu em nenhuma faixa. Fica aberta a primeira com itens, ou a primeira de todas.
   const [escolhida, setEscolhida] = useState<string | null | undefined>(undefined);
@@ -73,7 +77,17 @@ export function SanfonaGrade({ visao, quantidades, refDestacada, aoMudar }: Prop
                       {/* Com a miniatura, o nome fica com pelo menos 8rem: no celular, os botões descem para a linha de baixo. */}
                       <span className={`flex-1 ${comFotos ? 'min-w-32' : 'min-w-0'}`}>
                         <span className={`block text-sm font-bold ${disponivel ? 'text-marinho' : 'text-cinza'}`}>{p.rotulo}</span>
-                        {p.medida && <span className="block font-mono text-[11px] text-cinza [overflow-wrap:anywhere]">{p.medida}</span>}
+                        {(p.medida || precos) && (
+                          <span className="block font-mono text-[11px] text-cinza [overflow-wrap:anywhere]">
+                            {p.medida}
+                            {precos && (
+                              <>
+                                {p.medida ? ' · ' : ''}
+                                <PrecoUnitario centavos={precoDoValor(principal, p.id, precos)} />
+                              </>
+                            )}
+                          </span>
+                        )}
                       </span>
                       <div className="ml-auto">
                         {disponivel ? (
````

````diff
diff --git a/src/componentes/grade/PlanilhaGrade.tsx b/src/componentes/grade/PlanilhaGrade.tsx
index dcca031..ec40776 100644
--- a/src/componentes/grade/PlanilhaGrade.tsx
+++ b/src/componentes/grade/PlanilhaGrade.tsx
@@ -4,6 +4,8 @@ import { useRef, type KeyboardEvent } from 'react';
 import { chaveCelula } from '@/lib/grade/celulas';
 import { moverNaPlanilha, type Direcao } from '@/lib/grade/navegacao';
 import { definirQuantidade, lerQuantidade, totalDaColuna, totalDaLinha, totalDe, type Quantidades } from '@/lib/grade/quantidades';
+import { precoDoValor, textoDoTotal, valorDaGrade, type PrecosDoProduto } from '@/lib/pedido/valores';
+import { reaisComSimbolo } from '@/lib/texto/reais';
 import type { VisaoGrade } from '@/lib/grade/visao';
 import { Amostra } from './Amostra';
 import { Miniatura } from './Miniatura';
@@ -16,6 +18,8 @@ type Props = {
   aoMudar: (quantidades: Quantidades) => void;
   /** A última célula focada: é a que "Preencher linha" copia. */
   aoSelecionar: (chave: string) => void;
+  /** Os preços de quem entrou: acrescentam as colunas "Preço un." e "Valor". Sem eles, a planilha é a de sempre. */
+  precos?: PrecosDoProduto;
 };
 
 const TECLAS: Partial<Record<string, Direcao>> = {
@@ -30,7 +34,7 @@ const TECLAS: Partial<Record<string, Direcao>> = {
 const FIXA = 'sticky left-0 z-10';
 
 /** Planilha da grade com dois eixos (spec §8.5, tela ≥ 900 px): valores principais × secundários. */
-export function PlanilhaGrade({ visao, quantidades, refDestacada, aoMudar, aoSelecionar }: Props) {
+export function PlanilhaGrade({ visao, quantidades, refDestacada, aoMudar, aoSelecionar, precos }: Props) {
   const tabela = useRef<HTMLTableElement>(null);
   const { principal, secundario } = visao;
   if (!principal || !secundario) return null;
@@ -72,6 +76,11 @@ export function PlanilhaGrade({ visao, quantidades, refDestacada, aoMudar, aoSel
                 Medida
               </th>
             )}
+            {precos && (
+              <th scope="col" className="px-2 py-2 text-right font-normal">
+                Preço un.
+              </th>
+            )}
             {secundario.valores.map((s) => (
               <th key={s.id} scope="col" className="px-1 py-2 font-normal">
                 <span className="flex flex-col items-center gap-1">
@@ -83,12 +92,18 @@ export function PlanilhaGrade({ visao, quantidades, refDestacada, aoMudar, aoSel
             <th scope="col" className="px-2 py-2 text-right font-normal">
               Total
             </th>
+            {precos && (
+              <th scope="col" className="px-2 py-2 text-right font-normal">
+                Valor
+              </th>
+            )}
           </tr>
         </thead>
         <tbody>
           {principal.valores.map((p) => {
             const destacada = refDestacada !== null && p.ref === refDestacada;
             const totalLinha = totalDaLinha(visao, quantidades, p.id);
+            const unitario = precos ? precoDoValor(principal, p.id, precos) : null;
             return (
               <tr
                 key={p.id}
@@ -106,6 +121,7 @@ export function PlanilhaGrade({ visao, quantidades, refDestacada, aoMudar, aoSel
                   )}
                 </th>
                 {temMedida && <td className="whitespace-nowrap px-2 text-cinza">{p.medida ?? '—'}</td>}
+                {precos && <td className="whitespace-nowrap px-2 text-right text-marinho">{unitario === null ? 'sob consulta' : reaisComSimbolo(unitario)}</td>}
                 {secundario.valores.map((s) => {
                   const chave = chaveCelula(p.id, s.id);
                   if (!validas.has(chave)) {
@@ -142,6 +158,11 @@ export function PlanilhaGrade({ visao, quantidades, refDestacada, aoMudar, aoSel
                   );
                 })}
                 <td className="px-2 text-right font-semibold text-marinho">{totalLinha > 0 ? totalLinha : ''}</td>
+                {precos && (
+                  <td className="whitespace-nowrap px-2 text-right font-semibold text-marinho">
+                    {totalLinha > 0 ? (unitario === null ? 'sob consulta' : reaisComSimbolo(unitario * totalLinha)) : ''}
+                  </td>
+                )}
               </tr>
             );
           })}
@@ -152,6 +173,7 @@ export function PlanilhaGrade({ visao, quantidades, refDestacada, aoMudar, aoSel
               Total
             </th>
             {temMedida && <td />}
+            {precos && <td />}
             {secundario.valores.map((s) => {
               const totalColuna = totalDaColuna(visao, quantidades, s.id);
               return (
@@ -161,6 +183,11 @@ export function PlanilhaGrade({ visao, quantidades, refDestacada, aoMudar, aoSel
               );
             })}
             <td className="px-2 py-2 text-right font-semibold text-marinho">{totalDe(quantidades)}</td>
+            {precos && (
+              <td className="whitespace-nowrap px-2 py-2 text-right text-xs text-marinho">
+                {totalDe(quantidades) > 0 ? textoDoTotal(valorDaGrade(visao, quantidades, precos)) : ''}
+              </td>
+            )}
           </tr>
         </tfoot>
       </table>
````

````diff
diff --git a/src/componentes/grade/BarraGrade.tsx b/src/componentes/grade/BarraGrade.tsx
index 3a26fac..3e44e33 100644
--- a/src/componentes/grade/BarraGrade.tsx
+++ b/src/componentes/grade/BarraGrade.tsx
@@ -9,15 +9,24 @@ type Props = {
   aoConfirmar: () => void;
   aviso: AvisoGrade;
   persistente: boolean;
+  /** O valor em reais da grade, para quem entrou: "R$ 310,40" ou "R$ 144,00 + itens sob consulta". */
+  valor?: string | null;
 };
 
 /** Rodapé fixo da grade (spec §8.5): total sempre visível, o botão principal e o aviso depois de gravar. */
-export function BarraGrade({ total, rotuloBotao, desabilitado, aoConfirmar, aviso, persistente }: Props) {
+export function BarraGrade({ total, rotuloBotao, desabilitado, aoConfirmar, aviso, persistente, valor }: Props) {
   return (
     <div className="sticky bottom-0 z-20 -mx-4 mt-4 border-t-2 border-marinho bg-concreto px-4 py-3 sm:-mx-6 sm:px-6">
       <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
         <p aria-live="polite" className="font-mono text-[11px] uppercase text-cinza">
           Total desta grade: <strong className="texto-secao font-sans text-2xl text-marinho">{total} un.</strong>
+          {valor && (
+            <>
+              {' '}
+              <span aria-hidden="true">·</span>{' '}
+              <strong className="texto-secao font-sans text-xl text-marinho">{valor}</strong>
+            </>
+          )}
         </p>
         <button
           type="button"
````

````diff
diff --git a/src/componentes/grade/GradePedido.tsx b/src/componentes/grade/GradePedido.tsx
index 000c222..b5ed4d5 100644
--- a/src/componentes/grade/GradePedido.tsx
+++ b/src/componentes/grade/GradePedido.tsx
@@ -1,18 +1,23 @@
 'use client';
 
 import { useMemo, useState } from 'react';
+import { AvisoDosPrecos } from '@/componentes/clientes/AvisoDosPrecos';
+import { useAreaDoCliente } from '@/componentes/clientes/useAreaDoCliente';
 import { DialogoConfirmacao } from '@/componentes/comum/DialogoConfirmacao';
 import { usePedido, usePedidoPersistente } from '@/componentes/pedido/usePedido';
 import { mostrarFotoDaVariante } from '@/componentes/produto/canalDaVariante';
 import { CHAVE_SEM_EIXOS } from '@/lib/grade/celulas';
 import { apenasValidas, definirQuantidade, linhaQueMudou, mesmasQuantidades, preencherLinha, totalDe, type Quantidades } from '@/lib/grade/quantidades';
 import type { VisaoGrade } from '@/lib/grade/visao';
+import { armazemDaArea } from '@/lib/clientes/area-na-memoria';
 import { armazemPedido } from '@/lib/pedido/armazem';
 import { itemDoPedido, salvarItem } from '@/lib/pedido/pedido';
+import { precoDoValor, textoDoTotal, valorDaGrade } from '@/lib/pedido/valores';
 import { BarraGrade, type AvisoGrade } from './BarraGrade';
 import { ControleQuantidade } from './ControleQuantidade';
 import { ListaUmEixo } from './ListaUmEixo';
 import { PlanilhaGrade } from './PlanilhaGrade';
+import { PrecoUnitario } from './PrecoUnitario';
 import { SanfonaGrade } from './SanfonaGrade';
 import { useMidia } from './useMidia';
 
@@ -29,6 +34,9 @@ export function GradePedido({ visao, refDestacada }: Props) {
   const pedido = usePedido();
   const persistente = usePedidoPersistente();
   const planilha = useMidia(MIDIA_PLANILHA);
+  // Quem entrou vê os preços da categoria dele (vêm da memória da página, nunca do pedido guardado); o anônimo não vê nada.
+  const area = useAreaDoCliente();
+  const precos = area.estado === 'pronto' ? (Object.hasOwn(area.precos, visao.produtoId) ? area.precos[visao.produtoId] : {}) : undefined;
   const item = itemDoPedido(pedido, visao.produtoId);
   const salvas = useMemo(() => apenasValidas(item?.quantidades ?? {}, visao.celulas), [item, visao.celulas]);
   // null: a grade mostra o que está no pedido. Ao editar, vale o rascunho, até o botão principal gravar.
@@ -65,10 +73,12 @@ export function GradePedido({ visao, refDestacada }: Props) {
   else if (total === 0) botao = { rotulo: 'Remover do pedido', desabilitado: false };
   else botao = { rotulo: 'Atualizar pedido', desabilitado: mesmasQuantidades(quantidades, salvas) };
 
-  const forma = { visao, quantidades, refDestacada, aoMudar: mudar };
+  const forma = { visao, quantidades, refDestacada, aoMudar: mudar, precos };
+  const valor = precos && total > 0 ? textoDoTotal(valorDaGrade(visao, quantidades, precos)) : null;
 
   return (
     <div>
+      <AvisoDosPrecos area={area} aoTentar={() => void armazemDaArea.recarregar()} className="mb-3" />
       {visao.forma !== 'sem-eixos' && (
         <div className="mb-3 flex flex-wrap justify-end gap-2">
           {visao.forma === 'dois-eixos' && planilha && (
@@ -91,6 +101,11 @@ export function GradePedido({ visao, refDestacada }: Props) {
             valor={quantidades[CHAVE_SEM_EIXOS] ?? 0}
             aoMudar={(n) => mudar(definirQuantidade(quantidades, CHAVE_SEM_EIXOS, n))}
           />
+          {precos && (
+            <span className="font-mono text-xs text-cinza">
+              <PrecoUnitario centavos={precoDoValor(null, CHAVE_SEM_EIXOS, precos)} />
+            </span>
+          )}
         </div>
       )}
       {visao.forma === 'um-eixo' && <ListaUmEixo {...forma} />}
@@ -103,6 +118,7 @@ export function GradePedido({ visao, refDestacada }: Props) {
         aoConfirmar={gravar}
         aviso={aviso}
         persistente={persistente}
+        valor={valor}
       />
       <DialogoConfirmacao
         aberto={confirmandoLimpar}
````

- [ ] **Passo 4: rode e veja passar**

```bash
npx tsc --noEmit
npx vitest run src/componentes/grade
npx vitest run
```

Esperado: `tsc` sem saída; `Test Files  3 passed (3)` e `Tests  33 passed (33)`; na suíte inteira, `Test Files  199 passed (199)` e `Tests  1882 passed (1882)`.

- [ ] **Passo 5: commit**

```bash
git add -A
git commit -m "feat: a página do produto de quem entrou mostra o preço por tamanho, o valor das linhas e o total em reais, com \"sob consulta\""
```

---

### Task 6: o pedido com valores e "Dados da sua conta"

A página do pedido, para quem entrou:
- **Renova os preços e a conta sempre que abre,** mostrando o que já havia até chegar o novo. A mensagem sai com os valores e os dados de agora.
- **Cada produto** mostra "15 × R$ 9,60 = R$ 144,00" em cada linha ("6 un. · preço sob consulta" sem preço) e o subtotal em reais. Embaixo da lista, o total geral.
- **"Dados da sua conta"** no lugar de "Dados da loja": razão social, nome fantasia, CNPJ, cidade/UF e contato, só para ler, com o link "Alterar em Minha conta". A única caixa para digitar é a das observações (que continuam por pedido).
- **O envio** monta `montarMensagemDoCliente`. Não há formulário nem validação, e o clique continua sem esperar nada: tudo já está na memória.
- **Enquanto os preços chegam,** o lado do formulário diz "Carregando os seus preços…" e ainda não oferece o envio. **Se não chegam,** um aviso com "Tentar de novo" e o formulário de sempre, que envia sem valores.
- **O que foi digitado antes de entrar** no formulário do lojista continua guardado, sem se misturar com a conta: se o login acabar, o formulário volta como estava.

**Arquivos:**
- Criar: `src/componentes/pedido/DadosDaConta.tsx`
- Modificar: `src/componentes/pedido/PaginaPedido.tsx`, `ItemDoPedido.tsx`, `EnvioPedido.tsx`, `FormularioLojista.tsx`, `src/componentes/clientes/AvisoDosPrecos.tsx`
- Testes: modificar `src/componentes/pedido/PaginaPedido.test.tsx`, `EnvioPedido.test.tsx`

**Interfaces:**
- Consome: `useAreaDoCliente({ renovar: true })`, `armazemDaArea.recarregar` (Task 2); `valorizarPedido`, `textoDaConta`, `textoDoTotal`, `ItemValorizado`, `Total` (Task 3); `montarMensagemDoCliente` (Task 4); `AvisoDosPrecos` (Task 5).
- Produz:
  - `DadosDaConta({ conta })`;
  - `CampoObservacoes({ valor, erro?, aoMudar })`, extraído de `FormularioLojista`;
  - `EnvioPedido` com a propriedade opcional `cliente?: { conta, itens, total }` e `ItemDoPedido` com `valorizado?`.

- [ ] **Passo 1: escreva os testes**

Aplique com `git apply`:

````diff
diff --git a/src/componentes/pedido/PaginaPedido.test.tsx b/src/componentes/pedido/PaginaPedido.test.tsx
index 1457f81..8f38f98 100644
--- a/src/componentes/pedido/PaginaPedido.test.tsx
+++ b/src/componentes/pedido/PaginaPedido.test.tsx
@@ -1,13 +1,30 @@
 // @vitest-environment jsdom
 import { fireEvent, render, screen, within } from '@testing-library/react';
 import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
+import type { PrecosDoCliente } from '@/lib/api/tipos';
 import { limparCacheIndice } from '@/lib/busca/carregar-indice';
+import { armazemDaArea, type AreaDoCliente } from '@/lib/clientes/area-na-memoria';
+import { CLIENTE_VALIDO } from '@/lib/clientes/teste-clientes';
 import { conteudoExemplo } from '@/lib/conteudo/exemplo';
 import { gerarCatalogo } from '@/lib/conteudo/indice';
 import { armazemPedido } from '@/lib/pedido/armazem';
-import { salvarItem } from '@/lib/pedido/pedido';
+import { definirLojista, salvarItem } from '@/lib/pedido/pedido';
 import { PaginaPedido } from './PaginaPedido';
 
+// O que a página sabe de quem entrou vem da memória da página; cada teste diz qual é a situação.
+const { area } = vi.hoisted(() => ({ area: { atual: { estado: 'anonimo' } as AreaDoCliente, opcoes: [] as unknown[] } }));
+vi.mock('@/componentes/clientes/useAreaDoCliente', () => ({
+  useAreaDoCliente: (opcoes?: unknown) => {
+    area.opcoes.push(opcoes);
+    return area.atual;
+  },
+}));
+const pronto = (precos: PrecosDoCliente): AreaDoCliente => ({
+  estado: 'pronto',
+  precos,
+  conta: { nome: 'Boa Vista Agro', dados: { ...CLIENTE_VALIDO, email: 'compras@boavista.com.br', cnpj: '11222333000181' }, alteradoEm: '2026-10-02T15:00:00.000Z' },
+});
+
 const catalogo = gerarCatalogo(conteudoExemplo(), '2026-10-01T12:00:00.000Z');
 const ok = () => ({ ok: true, status: 200, json: async () => catalogo }) as Response;
 const falha = () => ({ ok: false, status: 500, json: async () => ({}) }) as Response;
@@ -25,13 +42,18 @@ describe('PaginaPedido', () => {
   const buscarArquivo = vi.fn();
 
   beforeEach(() => {
+    area.atual = { estado: 'anonimo' };
+    area.opcoes = [];
     localStorage.clear();
     armazemPedido.esquecer();
     limparCacheIndice();
     buscarArquivo.mockReset().mockResolvedValue(ok());
     vi.stubGlobal('fetch', buscarArquivo);
   });
-  afterEach(() => vi.unstubAllGlobals());
+  afterEach(() => {
+    vi.unstubAllGlobals();
+    vi.restoreAllMocks();
+  });
 
   it('lista os produtos na ordem de inclusão, com as células, o subtotal e o total', async () => {
     comPedido();
@@ -73,3 +95,100 @@ describe('PaginaPedido', () => {
     expect(screen.getByText('1 produto · 6 un.')).toBeInTheDocument();
   });
 });
+
+describe('PaginaPedido para quem entrou', () => {
+  // O Nº 04 da coleira não tem preço: "sob consulta".
+  const precos: PrecosDoCliente = { 'coleira-teste': { 'n-03': 820 }, 'cinto-teste': { _: 8900 } };
+  const abrir = vi.fn();
+  const digitar = (nome: string, valor: string) => fireEvent.change(screen.getByRole('textbox', { name: nome }), { target: { value: valor } });
+  const linkAberto = () => decodeURIComponent(String(abrir.mock.calls[0][0]).split('?text=')[1]);
+
+  beforeEach(() => {
+    localStorage.clear();
+    armazemPedido.esquecer();
+    limparCacheIndice();
+    area.atual = pronto(precos);
+    area.opcoes = [];
+    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(ok()));
+    abrir.mockReset().mockReturnValue(null);
+    vi.spyOn(window, 'open').mockImplementation(abrir);
+  });
+  afterEach(() => {
+    vi.unstubAllGlobals();
+    vi.restoreAllMocks();
+  });
+
+  it('mostra o valor de cada linha, o subtotal de cada produto e o total em reais, com "sob consulta"', async () => {
+    comPedido();
+    render(pagina);
+    await screen.findByRole('heading', { level: 3, name: 'Coleira Teste' });
+    expect(screen.getByText('10 × R$ 8,20 = R$ 82,00')).toBeInTheDocument();
+    expect(screen.getByText('6 un. · preço sob consulta')).toBeInTheDocument();
+    expect(screen.getByText('6 × R$ 89,00 = R$ 534,00')).toBeInTheDocument();
+    expect(screen.getAllByText(/^Subtotal:/).map((p) => p.textContent)).toEqual(['Subtotal: 16 un. · R$ 82,00 + itens sob consulta', 'Subtotal: 6 un. · R$ 534,00']);
+    expect(screen.getByText('2 produtos · 22 un.')).toBeInTheDocument();
+    expect(screen.getByText(/^Total:/)).toHaveTextContent('Total: R$ 616,00 + itens sob consulta');
+    // A página do pedido renova os preços e a conta sempre que abre.
+    expect(area.opcoes.every((o) => (o as { renovar?: boolean }).renovar === true)).toBe(true);
+  });
+
+  it('"Dados da sua conta" só para leitura, com o link para Minha conta, e só as observações para digitar', async () => {
+    comPedido();
+    render(pagina);
+    expect(await screen.findByRole('heading', { level: 2, name: 'Dados da sua conta' })).toBeInTheDocument();
+    for (const texto of ['Agropecuária Boa Vista Ltda', 'Boa Vista Agro', '11.222.333/0001-81', 'Capinzal/SC', 'Maria Souza']) {
+      expect(screen.getByText(texto)).toBeInTheDocument();
+    }
+    expect(screen.getByRole('link', { name: 'Alterar em Minha conta' })).toHaveAttribute('href', '/conta');
+    expect(screen.getAllByRole('textbox').map((c) => c.getAttribute('name'))).toEqual(['observacoes']);
+    expect(screen.queryByText('Rua Fortunato Melotto')).toBeNull();
+  });
+
+  it('enviar abre o WhatsApp com os dados da conta e os valores, sem pedir os dados da loja e sem mexer no que foi digitado antes', async () => {
+    comPedido();
+    armazemPedido.atualizar((p) => definirLojista(p, { loja: 'Loja digitada sem entrar', comprador: 'Ana' }));
+    render(pagina);
+    await screen.findByRole('heading', { level: 3, name: 'Coleira Teste' });
+    digitar('Observações (opcional)', 'entregar na terça');
+    fireEvent.click(screen.getByRole('button', { name: 'Enviar pelo WhatsApp' }));
+    expect(abrir).toHaveBeenCalledOnce();
+    const mensagem = linkAberto();
+    expect(mensagem).toContain('Loja: Agropecuária Boa Vista Ltda (Boa Vista Agro) · CNPJ 11.222.333/0001-81');
+    expect(mensagem).toContain('Cidade: Capinzal/SC · Contato: Maria Souza');
+    expect(mensagem).toContain('Nº 03 (Ref. 1594): Azul 10\n  10 un. × R$ 8,20 = R$ 82,00');
+    expect(mensagem).toContain('*Total: 22 un. em 2 produtos · R$ 616,00 + itens sob consulta*');
+    expect(mensagem).toContain('Obs.: entregar na terça');
+    expect(mensagem).not.toMatch(/Loja digitada|Ana|lojista|atacado|categoria/i);
+    expect(screen.queryByRole('alert')).toBeNull();
+    // O que a pessoa digitou antes de entrar continua guardado, sem se misturar com a conta.
+    expect(armazemPedido.obter().lojista).toMatchObject({ loja: 'Loja digitada sem entrar', comprador: 'Ana', observacoes: 'entregar na terça' });
+  });
+
+  it('se o login acabar, o formulário de sempre volta, com o que estava guardado', async () => {
+    comPedido();
+    armazemPedido.atualizar((p) => definirLojista(p, { loja: 'Loja digitada sem entrar' }));
+    const { rerender } = render(pagina);
+    await screen.findByRole('heading', { level: 2, name: 'Dados da sua conta' });
+    area.atual = { estado: 'anonimo' };
+    rerender(<PaginaPedido whatsapp="554935552636" nomeLoja="Pacce Coleiras" hrefMontar="/linha/profissional" />);
+    expect(screen.getByRole('heading', { level: 2, name: 'Dados da loja' })).toBeInTheDocument();
+    expect(screen.getByRole('textbox', { name: 'Nome da loja ou razão social' })).toHaveValue('Loja digitada sem entrar');
+    expect(document.body.textContent).not.toMatch(/R\$|sob consulta/);
+  });
+
+  it('enquanto os preços chegam, a página diz e ainda não oferece o envio; se não chegarem, oferece tentar de novo e o formulário de sempre', async () => {
+    comPedido();
+    area.atual = { estado: 'carregando' };
+    const { rerender } = render(pagina);
+    await screen.findByRole('heading', { level: 3, name: 'Coleira Teste' });
+    expect(screen.getByText('Carregando os seus preços…')).toBeInTheDocument();
+    expect(screen.queryByRole('button', { name: 'Enviar pelo WhatsApp' })).toBeNull();
+    area.atual = { estado: 'erro' };
+    const recarregar = vi.spyOn(armazemDaArea, 'recarregar').mockResolvedValue();
+    rerender(<PaginaPedido whatsapp="554935552636" nomeLoja="Pacce Coleiras" hrefMontar="/linha/profissional" />);
+    expect(screen.getByRole('alert')).toHaveTextContent('Não foi possível carregar os seus preços.');
+    expect(screen.getByRole('textbox', { name: 'Nome da loja ou razão social' })).toBeInTheDocument();
+    fireEvent.click(screen.getByRole('button', { name: 'Tentar de novo' }));
+    expect(recarregar).toHaveBeenCalledOnce();
+  });
+});
````

````diff
diff --git a/src/componentes/pedido/EnvioPedido.test.tsx b/src/componentes/pedido/EnvioPedido.test.tsx
index aac8a73..6bf5cbf 100644
--- a/src/componentes/pedido/EnvioPedido.test.tsx
+++ b/src/componentes/pedido/EnvioPedido.test.tsx
@@ -5,7 +5,9 @@ import { conteudoExemplo } from '@/lib/conteudo/exemplo';
 import { gerarCatalogo } from '@/lib/conteudo/indice';
 import { armazemPedido } from '@/lib/pedido/armazem';
 import { salvarItem } from '@/lib/pedido/pedido';
+import { CLIENTE_VALIDO } from '@/lib/clientes/teste-clientes';
 import { resumirPedido } from '@/lib/pedido/resumo';
+import { valorizarPedido } from '@/lib/pedido/valores';
 import { linkWhatsApp } from '@/lib/pedido/whatsapp';
 import { EnvioPedido } from './EnvioPedido';
 import { usePedido } from './usePedido';
@@ -13,10 +15,12 @@ import { usePedido } from './usePedido';
 const produtos = gerarCatalogo(conteudoExemplo(), '2026-10-01T12:00:00.000Z').produtos;
 const WHATSAPP = '554935552636';
 
-function Envio({ limiteMensagem }: { limiteMensagem?: number }) {
+function Envio({ limiteMensagem, comPrecos = false }: { limiteMensagem?: number; comPrecos?: boolean }) {
   const pedido = usePedido();
+  const valorizado = valorizarPedido(resumirPedido(pedido, produtos), { 'cinto-teste': { _: 8900 } });
   return (
     <EnvioPedido
+      cliente={comPrecos ? { conta: CLIENTE_VALIDO, itens: valorizado.itens, total: valorizado.total } : undefined}
       itens={resumirPedido(pedido, produtos)}
       lojista={pedido.lojista}
       whatsapp={WHATSAPP}
@@ -117,6 +121,36 @@ describe('EnvioPedido', () => {
     expect(armazemPedido.obter().lojista.loja).toBe('Pet Shop Exemplo Ltda');
   });
 
+  it('de quem entrou: sem formulário nem erros, abre o WhatsApp com os dados da conta e os valores', () => {
+    render(<Envio comPrecos />);
+    expect(screen.queryByRole('textbox', { name: 'Nome da loja ou razão social' })).toBeNull();
+    fireEvent.click(screen.getByRole('button', { name: 'Enviar pelo WhatsApp' }));
+    expect(screen.queryByRole('alert')).toBeNull();
+    const link = linkWhatsApp(
+      WHATSAPP,
+      [
+        '*PEDIDO · Pacce Coleiras*',
+        'Gerado em 01/10/2026 14:32 pelo catálogo online',
+        'Loja: Agropecuária Boa Vista Ltda (Boa Vista Agro) · CNPJ 11.222.333/0001-81',
+        'Cidade: Capinzal/SC · Contato: Maria Souza',
+        '',
+        '*1) Cinto Teste* (Ref. 1727)',
+        'Quantidade: 6 un. × R$ 89,00 = R$ 534,00',
+        '',
+        '*Total: 6 un. em 1 produto · R$ 534,00*',
+      ].join('\n'),
+    );
+    expect(abrir).toHaveBeenCalledWith(link, '_blank', 'noopener');
+  });
+
+  it('de quem entrou, a mensagem longa também é copiada e o WhatsApp abre sem texto', async () => {
+    render(<Envio comPrecos limiteMensagem={50} />);
+    fireEvent.click(screen.getByRole('button', { name: 'Enviar pelo WhatsApp' }));
+    expect(abrir).toHaveBeenCalledWith(linkWhatsApp(WHATSAPP), '_blank', 'noopener');
+    expect(escrever).toHaveBeenCalledOnce();
+    expect(String(escrever.mock.calls[0][0])).toContain('*Total: 6 un. em 1 produto · R$ 534,00*');
+  });
+
   it('"Não, manter" fecha a pergunta e mantém o pedido', () => {
     render(<Envio />);
     preencher();
````

- [ ] **Passo 2: rode e veja falhar**

```bash
npx vitest run src/componentes/pedido
```

Esperado: `Test Files  2 failed (2)` e `Tests  7 failed | 13 passed (20)`. Falham os testes de quem entrou; os de quem não entrou continuam passando.

- [ ] **Passo 3: implemente**

Crie `src/componentes/pedido/DadosDaConta.tsx`:

````tsx
import Link from 'next/link';
import type { DadosDoCliente } from '@/lib/clientes/dados';
import { formatarCnpj } from '@/lib/pedido/cnpj';

const ROTULO = 'font-mono text-[11px] uppercase text-cinza';
const VALOR = 'mt-0.5 text-base [overflow-wrap:anywhere]';

/**
 * "Dados da sua conta" no pedido de quem entrou (spec da fase 8, §7.7): só para leitura. São os que a mensagem do WhatsApp usa
 * (o endereço não vai nela). Para mudar algum, a pessoa vai a Minha conta.
 */
export function DadosDaConta({ conta }: { conta: DadosDoCliente }) {
  return (
    <div>
      <dl className="grid gap-3">
        <div>
          <dt className={ROTULO}>Razão social</dt>
          <dd className={VALOR}>{conta.razaoSocial}</dd>
        </div>
        {conta.nomeFantasia && (
          <div>
            <dt className={ROTULO}>Nome fantasia</dt>
            <dd className={VALOR}>{conta.nomeFantasia}</dd>
          </div>
        )}
        <div>
          <dt className={ROTULO}>CNPJ</dt>
          <dd className={`${VALOR} font-mono`}>{formatarCnpj(conta.cnpj)}</dd>
        </div>
        <div>
          <dt className={ROTULO}>Cidade</dt>
          <dd className={VALOR}>
            {conta.cidade}/{conta.uf}
          </dd>
        </div>
        <div>
          <dt className={ROTULO}>Contato</dt>
          <dd className={VALOR}>{conta.contato}</dd>
        </div>
      </dl>
      <Link href="/conta" className="mt-2 inline-flex min-h-11 items-center font-semibold text-marinho underline">
        Alterar em Minha conta
      </Link>
    </div>
  );
}
````

Aplique com `git apply`:

````diff
diff --git a/src/componentes/clientes/AvisoDosPrecos.tsx b/src/componentes/clientes/AvisoDosPrecos.tsx
index 811a0d7..7051f74 100644
--- a/src/componentes/clientes/AvisoDosPrecos.tsx
+++ b/src/componentes/clientes/AvisoDosPrecos.tsx
@@ -17,7 +17,7 @@ export function AvisoDosPrecos({ area, aoTentar, className = '' }: Props) {
   if (area.estado === 'erro') {
     return (
       <div role="alert" className={`border-l-4 border-erro bg-white/70 px-3 py-2 text-sm ${className}`}>
-        <p>Não foi possível carregar os seus preços. A página segue sem valores.</p>
+        <p>Não foi possível carregar os seus preços. Sem eles, a página e o pedido seguem sem valores.</p>
         <button type="button" onClick={aoTentar} className="mt-1 inline-flex min-h-11 items-center font-semibold text-marinho underline">
           Tentar de novo
         </button>
````

````diff
diff --git a/src/componentes/pedido/FormularioLojista.tsx b/src/componentes/pedido/FormularioLojista.tsx
index b801e9d..ae2f131 100644
--- a/src/componentes/pedido/FormularioLojista.tsx
+++ b/src/componentes/pedido/FormularioLojista.tsx
@@ -17,6 +17,37 @@ const EXEMPLOS_LOJISTA: Partial<Record<CampoLojista, string>> = {
   observacoes: 'Ex.: prazo de entrega, transportadora, forma de pagamento',
 };
 
+/** As observações do pedido (spec §8.7): valem por pedido, com ou sem login. O pedido de quem entrou só tem este campo. */
+export function CampoObservacoes({ valor, erro, aoMudar }: { valor: string; erro?: string; aoMudar: (valor: string) => void }) {
+  return (
+    <div>
+      <label htmlFor="lojista-observacoes" className={ROTULO}>
+        Observações (opcional)
+      </label>
+      <textarea
+        id="lojista-observacoes"
+        name="observacoes"
+        value={valor}
+        placeholder={EXEMPLOS_LOJISTA.observacoes}
+        aria-invalid={erro ? true : undefined}
+        aria-describedby={['lojista-observacoes-contador', erro ? 'lojista-observacoes-erro' : null].filter(Boolean).join(' ')}
+        onChange={(e) => aoMudar(e.target.value)}
+        rows={3}
+        maxLength={LIMITE_OBSERVACOES}
+        className={`${CAMPO} py-2`}
+      />
+      <p id="lojista-observacoes-contador" className="mt-1 text-right font-mono text-[11px] text-cinza">
+        {valor.length}/{LIMITE_OBSERVACOES}
+      </p>
+      {erro && (
+        <p id="lojista-observacoes-erro" className="mt-1 text-sm text-erro">
+          {erro}
+        </p>
+      )}
+    </div>
+  );
+}
+
 /** Campos do lojista (spec §8.7). Os ids `lojista-<campo>` recebem o foco quando há erro. */
 export function FormularioLojista({ dados, erros, aoMudar }: Props) {
   function ligar(campo: CampoLojista, descricao?: string) {
@@ -96,21 +127,7 @@ export function FormularioLojista({ dados, erros, aoMudar }: Props) {
         <input {...ligar('comprador')} type="text" required autoComplete="name" className={CAMPO} />
         {erro('comprador')}
       </div>
-      <div>
-        <label htmlFor="lojista-observacoes" className={ROTULO}>
-          Observações (opcional)
-        </label>
-        <textarea
-          {...ligar('observacoes', 'lojista-observacoes-contador')}
-          rows={3}
-          maxLength={LIMITE_OBSERVACOES}
-          className={`${CAMPO} py-2`}
-        />
-        <p id="lojista-observacoes-contador" className="mt-1 text-right font-mono text-[11px] text-cinza">
-          {dados.observacoes.length}/{LIMITE_OBSERVACOES}
-        </p>
-        {erro('observacoes')}
-      </div>
+      <CampoObservacoes valor={dados.observacoes} erro={erros.observacoes} aoMudar={(valor) => aoMudar('observacoes', valor)} />
     </div>
   );
 }
````

````diff
diff --git a/src/componentes/pedido/ItemDoPedido.tsx b/src/componentes/pedido/ItemDoPedido.tsx
index ecab956..b661f01 100644
--- a/src/componentes/pedido/ItemDoPedido.tsx
+++ b/src/componentes/pedido/ItemDoPedido.tsx
@@ -2,11 +2,17 @@ import Link from 'next/link';
 import { EtiquetaRef } from '@/componentes/vitrine/EtiquetaRef';
 import { urlWebp } from '@/lib/imagens/variantes';
 import { textoLinha, type ResumoItem } from '@/lib/pedido/resumo';
+import { textoDaConta, textoDoTotal, type ItemValorizado } from '@/lib/pedido/valores';
 
-type Props = { resumo: ResumoItem; aoRemover: () => void };
+type Props = {
+  resumo: ResumoItem;
+  aoRemover: () => void;
+  /** Os valores de quem entrou: "15 × R$ 9,60 = R$ 144,00" em cada linha e o subtotal em reais. */
+  valorizado?: ItemValorizado;
+};
 
 /** Um produto na página do pedido (spec §8.7): foto, nome, REF geral, células, subtotal e ações. */
-export function ItemDoPedido({ resumo, aoRemover }: Props) {
+export function ItemDoPedido({ resumo, aoRemover, valorizado }: Props) {
   const { produto } = resumo;
   return (
     <li className="flex gap-3 border-b border-borda py-4 sm:gap-4">
@@ -26,11 +32,20 @@ export function ItemDoPedido({ resumo, aoRemover }: Props) {
         <h3 className="texto-cartao mt-1 text-base leading-tight [overflow-wrap:anywhere]">{produto.nome}</h3>
         <ul className="mt-2 space-y-0.5 font-mono text-xs [overflow-wrap:anywhere]">
           {resumo.linhas.map((linha, i) => (
-            <li key={i}>{textoLinha(linha)}</li>
+            <li key={i}>
+              {textoLinha(linha)}
+              {valorizado && <span className="block font-semibold text-marinho">{textoDaConta(valorizado.linhas[i], false)}</span>}
+            </li>
           ))}
         </ul>
         <p className="mt-2 font-mono text-[11px] uppercase text-cinza">
           Subtotal: <strong className="text-marinho">{resumo.total} un.</strong>
+          {valorizado && (
+            <>
+              {' '}
+              · <strong className="text-marinho">{textoDoTotal(valorizado.total)}</strong>
+            </>
+          )}
         </p>
         <div className="mt-2 flex flex-wrap gap-2">
           <Link
````

````diff
diff --git a/src/componentes/pedido/EnvioPedido.tsx b/src/componentes/pedido/EnvioPedido.tsx
index bd3e3cf..e246dfc 100644
--- a/src/componentes/pedido/EnvioPedido.tsx
+++ b/src/componentes/pedido/EnvioPedido.tsx
@@ -2,20 +2,28 @@
 
 import { useState, type FormEvent } from 'react';
 import { DialogoConfirmacao } from '@/componentes/comum/DialogoConfirmacao';
+import type { DadosDoCliente } from '@/lib/clientes/dados';
 import { armazemPedido } from '@/lib/pedido/armazem';
 import { CAMPOS_LOJISTA, validarLojista, type CampoLojista, type DadosLojista } from '@/lib/pedido/lojista';
-import { montarMensagem } from '@/lib/pedido/mensagem';
+import { montarMensagem, montarMensagemDoCliente } from '@/lib/pedido/mensagem';
 import { definirLojista, limparItens } from '@/lib/pedido/pedido';
 import type { ResumoItem } from '@/lib/pedido/resumo';
+import type { ItemValorizado, Total } from '@/lib/pedido/valores';
 import { cabeNoLink, LIMITE_MENSAGEM_WHATSAPP, linkWhatsApp } from '@/lib/pedido/whatsapp';
 import { copiarTexto } from './copiarTexto';
-import { FormularioLojista } from './FormularioLojista';
+import { DadosDaConta } from './DadosDaConta';
+import { CampoObservacoes, FormularioLojista } from './FormularioLojista';
 
 type Props = {
   itens: ResumoItem[];
   lojista: DadosLojista;
   whatsapp: string;
   nomeLoja: string;
+  /**
+   * Quem entrou (spec da fase 8, §7.7): os dados da conta no lugar do formulário, e a mensagem com os valores. Sem isto, é o pedido
+   * de sempre. Tudo já está na memória da página: o clique que abre o WhatsApp não espera nada.
+   */
+  cliente?: { conta: DadosDoCliente; itens: readonly ItemValorizado[]; total: Total };
   /** Só para testes: troca o LIMITE_MENSAGEM_WHATSAPP. */
   limiteMensagem?: number;
 };
@@ -43,12 +51,13 @@ function TextoParaCopiar({ mensagem }: { mensagem: string }) {
 }
 
 /** Formulário do lojista e envio (spec §8.7): WhatsApp, cópia, "Limpar pedido" e "Conseguiu enviar?". */
-export function EnvioPedido({ itens, lojista, whatsapp, nomeLoja, limiteMensagem = LIMITE_MENSAGEM_WHATSAPP }: Props) {
+export function EnvioPedido({ itens, lojista, whatsapp, nomeLoja, cliente, limiteMensagem = LIMITE_MENSAGEM_WHATSAPP }: Props) {
   const [tentou, setTentou] = useState(false);
   const [envio, setEnvio] = useState<Envio | null>(null);
   const [copia, setCopia] = useState<Copia>(null);
   const [confirmandoLimpar, setConfirmandoLimpar] = useState(false);
-  const erros = tentou ? validarLojista(lojista) : {};
+  // Os dados de quem entrou vêm da conta, já validados no cadastro: não há o que conferir (as observações têm limite na caixa).
+  const erros = tentou && !cliente ? validarLojista(lojista) : {};
   const temErros = Object.keys(erros).length > 0;
 
   function mudarCampo(campo: CampoLojista, valor: string) {
@@ -57,6 +66,9 @@ export function EnvioPedido({ itens, lojista, whatsapp, nomeLoja, limiteMensagem
 
   /** Valida e monta a mensagem. Com erro, foca o primeiro campo inválido e devolve null. */
   function prepararMensagem(): string | null {
+    if (cliente) {
+      return montarMensagemDoCliente({ nomeLoja, conta: cliente.conta, observacoes: lojista.observacoes, itens: cliente.itens, total: cliente.total, agora: new Date() });
+    }
     setTentou(true);
     const encontrados = validarLojista(lojista);
     const primeiro = CAMPOS_LOJISTA.find((campo) => encontrados[campo]);
@@ -100,7 +112,14 @@ export function EnvioPedido({ itens, lojista, whatsapp, nomeLoja, limiteMensagem
 
   return (
     <form noValidate onSubmit={enviar}>
-      <FormularioLojista dados={lojista} erros={erros} aoMudar={mudarCampo} />
+      {cliente ? (
+        <div className="grid gap-4">
+          <DadosDaConta conta={cliente.conta} />
+          <CampoObservacoes valor={lojista.observacoes} aoMudar={(valor) => mudarCampo('observacoes', valor)} />
+        </div>
+      ) : (
+        <FormularioLojista dados={lojista} erros={erros} aoMudar={mudarCampo} />
+      )}
       <div className="mt-6 flex flex-wrap gap-2">
         <button
           type="submit"
````

````diff
diff --git a/src/componentes/pedido/PaginaPedido.tsx b/src/componentes/pedido/PaginaPedido.tsx
index a286fd9..90d28b3 100644
--- a/src/componentes/pedido/PaginaPedido.tsx
+++ b/src/componentes/pedido/PaginaPedido.tsx
@@ -2,12 +2,16 @@
 
 import Link from 'next/link';
 import { useEffect, useState } from 'react';
+import { AvisoDosPrecos } from '@/componentes/clientes/AvisoDosPrecos';
+import { useAreaDoCliente } from '@/componentes/clientes/useAreaDoCliente';
 import { DialogoConfirmacao } from '@/componentes/comum/DialogoConfirmacao';
 import { carregarIndice } from '@/lib/busca/carregar-indice';
 import type { ProdutoIndice } from '@/lib/conteudo/indice';
+import { armazemDaArea } from '@/lib/clientes/area-na-memoria';
 import { armazemPedido } from '@/lib/pedido/armazem';
 import { removerItem } from '@/lib/pedido/pedido';
 import { resumirPedido, type ResumoItem } from '@/lib/pedido/resumo';
+import { textoDoTotal, valorizarPedido } from '@/lib/pedido/valores';
 import { plural } from '@/lib/texto/plural';
 import { EnvioPedido } from './EnvioPedido';
 import { ItemDoPedido } from './ItemDoPedido';
@@ -25,6 +29,8 @@ export function PaginaPedido({ whatsapp, nomeLoja, hrefMontar }: Props) {
   const hidratado = useHidratado();
   const pedido = usePedido();
   const persistente = usePedidoPersistente();
+  // A página do pedido renova os preços e a conta sempre que abre: a mensagem sai com os valores e os dados de agora.
+  const area = useAreaDoCliente({ renovar: true });
   const [catalogo, setCatalogo] = useState<Catalogo>({ tipo: 'carregando' });
   const [removendo, setRemovendo] = useState<ResumoItem | null>(null);
   const temItens = pedido.itens.length > 0;
@@ -74,6 +80,7 @@ export function PaginaPedido({ whatsapp, nomeLoja, hrefMontar }: Props) {
 
   const itens = resumirPedido(pedido, catalogo.produtos);
   const unidades = itens.reduce((total, item) => total + item.total, 0);
+  const valorizado = area.estado === 'pronto' ? valorizarPedido(itens, area.precos) : null;
 
   return (
     <div className="mt-8 grid gap-10 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)] lg:items-start">
@@ -83,19 +90,37 @@ export function PaginaPedido({ whatsapp, nomeLoja, hrefMontar }: Props) {
         </h2>
         {avisoMemoria}
         <ol className="mt-4 border-t-2 border-marinho">
-          {itens.map((resumo) => (
-            <ItemDoPedido key={resumo.produto.id} resumo={resumo} aoRemover={() => setRemovendo(resumo)} />
+          {itens.map((resumo, i) => (
+            <ItemDoPedido key={resumo.produto.id} resumo={resumo} aoRemover={() => setRemovendo(resumo)} valorizado={valorizado?.itens[i]} />
           ))}
         </ol>
         <p className="mt-4 font-mono text-sm uppercase text-marinho">
           {itens.length} {plural(itens.length, 'produto', 'produtos')} · {unidades} un.
         </p>
+        {valorizado && (
+          <p className="mt-1 font-mono text-sm uppercase text-marinho">
+            Total: <strong className="texto-secao font-sans text-2xl">{textoDoTotal(valorizado.total)}</strong>
+          </p>
+        )}
       </section>
       <section aria-labelledby="pedido-dados" className="border-t-2 border-marinho bg-cartao p-4 sm:p-6">
         <h2 id="pedido-dados" className="texto-secao mb-4 text-2xl text-marinho">
-          Dados da loja
+          {valorizado ? 'Dados da sua conta' : 'Dados da loja'}
         </h2>
-        <EnvioPedido itens={itens} lojista={pedido.lojista} whatsapp={whatsapp} nomeLoja={nomeLoja} />
+        {area.estado === 'carregando' ? (
+          <AvisoDosPrecos area={area} aoTentar={() => void armazemDaArea.recarregar()} />
+        ) : (
+          <>
+            <AvisoDosPrecos area={area} aoTentar={() => void armazemDaArea.recarregar()} className="mb-4" />
+            <EnvioPedido
+              itens={itens}
+              lojista={pedido.lojista}
+              whatsapp={whatsapp}
+              nomeLoja={nomeLoja}
+              cliente={area.estado === 'pronto' && valorizado ? { conta: area.conta.dados, itens: valorizado.itens, total: valorizado.total } : undefined}
+            />
+          </>
+        )}
       </section>
       <DialogoConfirmacao
         aberto={removendo !== null}
````

- [ ] **Passo 4: rode e veja passar**

```bash
npx tsc --noEmit
npx vitest run src/componentes/pedido
npx vitest run
```

Esperado: `tsc` sem saída; `Test Files  2 passed (2)` e `Tests  20 passed (20)`; na suíte inteira, `Test Files  199 passed (199)` e `Tests  1889 passed (1889)`.

- [ ] **Passo 5: commit**

```bash
git add -A
git commit -m "feat: o pedido de quem entrou mostra os valores, os dados da sua conta e envia a mensagem do WhatsApp com os valores"
```

---

### Task 7: as guardas de vazamento e a 16ª conferência

Quatro guardas, para o preço não aparecer onde não pode:
- **Nada no navegador:** nenhum código do site (fora o pedido em montagem e o sinal com o nome) usa `localStorage`, `sessionStorage`, `indexedDB`, Cache API nem cookie. O painel tem as suas próprias guardas.
- **Nada em `out/`:** nenhum arquivo traz um preço da cópia fixa escrito como o site escreve ("R$ 7,80"), além do preço-sentinela de antes.
- **Nada nos PDFs:** o texto de cada PDF é lido de verdade (`lerPdf`, do pdfjs) e não tem "R$" nem os valores da cópia fixa. A conferência não passa à toa: exige que o texto tenha o catálogo.
- **Nada sem sessão no ar:** a 16ª conferência do `npm run conferir`, "Preços só para quem entrou", pede `GET /api/cliente/precos` sem cookie e exige 401 `nao-autenticado` com `Cache-Control: no-store`. Um 404 ou um HTML quer dizer que a Function não subiu.

**Arquivos:**
- Criar: `src/lib/clientes/sem-preco-no-navegador.test.ts`
- Modificar: `scripts/conferir/conferir.ts`, `README.md`, `docs/operacao.md` (a contagem das conferências)
- Testes: modificar `scripts/conferir/conferir.test.ts`, `e2e/precos-fora-do-site.spec.ts`

**Interfaces:**
- Consome: `lerPdf` (`scripts/pdf/ler-pdf.ts`), `formatarReais` (painel, só no teste), a cópia fixa dos testes.
- Produz: a conferência `Preços só para quem entrou` (a 16ª).

- [ ] **Passo 1: escreva os testes**

Crie `src/lib/clientes/sem-preco-no-navegador.test.ts`:

````ts
import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Os preços e os dados da conta ficam só na memória da página (spec da fase 8, §7.7): nada de localStorage, sessionStorage,
 * IndexedDB, Cache API ou cookie escrito pelo site para eles, para não ficarem num computador compartilhado depois de "Sair".
 * Só dois arquivos do site guardam algo no navegador: o pedido em montagem (sem preço nem dado da conta) e o sinal de quem entrou
 * (só o nome). O painel tem as suas próprias guardas (rascunho no IndexedDB).
 */
const PODEM_GUARDAR = ['src/lib/pedido/armazem.ts', 'src/lib/clientes/sinal.ts', 'src/lib/painel/', 'src/componentes/painel/', 'src/app/admin/'];

const semComentarios = (codigo: string) => codigo.replace(/\/\*[\s\S]*?\*\/|\/\/.*$/gm, '');
const GUARDA_NO_NAVEGADOR = /\b(?:localStorage|sessionStorage|indexedDB|caches)\b|document\.cookie/;

function codigo(pasta: string): string[] {
  return (fs.readdirSync(pasta, { recursive: true }) as string[])
    .map((arquivo) => path.join(pasta, arquivo).replaceAll('\\', '/'))
    .filter((arquivo) => /\.tsx?$/.test(arquivo) && !/\.test\.tsx?$/.test(arquivo) && !/\/teste-[^/]*$/.test(arquivo));
}

describe('o site não guarda preço nem conta no navegador', () => {
  it('só o pedido em montagem e o sinal de quem entrou usam o armazenamento do navegador', () => {
    const arquivos = codigo('src').filter((arquivo) => !PODEM_GUARDAR.some((p) => arquivo.startsWith(p)));
    expect(arquivos.length).toBeGreaterThan(100);
    expect(arquivos.filter((arquivo) => GUARDA_NO_NAVEGADOR.test(semComentarios(fs.readFileSync(arquivo, 'utf8'))))).toEqual([]);
  });

  it('a regra pega as formas de guardar que o navegador oferece', () => {
    for (const trecho of ["localStorage.setItem('a', b)", 'window.sessionStorage', 'indexedDB.open("x")', 'await caches.open("x")', "document.cookie = 'a=b'"]) {
      expect(GUARDA_NO_NAVEGADOR.test(trecho), trecho).toBe(true);
    }
    expect(GUARDA_NO_NAVEGADOR.test('const precos = armazemDaArea.obter();')).toBe(false);
  });
});
````

Aplique com `git apply`:

````diff
diff --git a/scripts/conferir/conferir.test.ts b/scripts/conferir/conferir.test.ts
index f93db6d..23b861d 100644
--- a/scripts/conferir/conferir.test.ts
+++ b/scripts/conferir/conferir.test.ts
@@ -28,6 +28,7 @@ function siteCerto(): Record<string, Resposta> {
     'GET /sitemap.xml': { cabecalhos: { 'content-type': 'application/xml' }, corpo: `<urlset><url><loc>${BASE}/</loc></url></urlset>` },
     'GET /api/estado': { status: 401, cabecalhos: { ...JSON_, 'cache-control': 'no-store' }, corpo: JSON.stringify({ erro: 'nao-autenticado', mensagem: 'Entre com a senha para continuar.' }) },
     'GET /api/cliente/conta': { status: 401, cabecalhos: { ...JSON_, 'cache-control': 'no-store' }, corpo: JSON.stringify({ erro: 'nao-autenticado', mensagem: 'Entre com o seu e-mail para continuar.' }) },
+    'GET /api/cliente/precos': { status: 401, cabecalhos: { ...JSON_, 'cache-control': 'no-store' }, corpo: JSON.stringify({ erro: 'nao-autenticado', mensagem: 'Entre com o seu e-mail para continuar.' }) },
     'GET /api/clientes/lista': { status: 401, cabecalhos: { ...JSON_, 'cache-control': 'no-store' }, corpo: JSON.stringify({ erro: 'nao-autenticado', mensagem: 'Entre com a senha para continuar.' }) },
     'POST /api/login': { status: 403, cabecalhos: JSON_, corpo: JSON.stringify({ erro: 'origem-invalida', mensagem: 'Requisição de outra origem.' }) },
   };
@@ -72,6 +73,7 @@ describe('conferirSite', () => {
       'API (Pages Functions)',
       'API da tela Clientes',
       'API da área do cliente',
+      'Preços só para quem entrou',
       'Variáveis do painel na Cloudflare',
     ]);
     expect(lista.find((c) => c.item === 'API da tela Clientes')?.detalhe).toBe('a lista dos clientes só abre com a sessão do painel (401 sem ela)');
@@ -87,6 +89,23 @@ describe('conferirSite', () => {
     expect((await conferir()).find((c) => c.item === 'Preços fora do site público')?.detalhe).toBe('precos.json não é servido (404)');
   });
 
+  it('os preços do cliente respondendo sem sessão (200), com cache, ou uma rota que não subiu (HTML) falham, dizendo o que viu', async () => {
+    const aberta = await conferir((site) => {
+      site['GET /api/cliente/precos'] = { status: 200, cabecalhos: { ...JSON_, 'cache-control': 'no-store' }, corpo: '{"coleira":{"n-02":780}}' };
+    });
+    expect(falhas(aberta)).toEqual(['Preços só para quem entrou: respondeu 200 (sem código), esperado 401 nao-autenticado']);
+    const comCache = await conferir((site) => {
+      site['GET /api/cliente/precos'] = { status: 401, cabecalhos: JSON_, corpo: JSON.stringify({ erro: 'nao-autenticado', mensagem: 'x' }) };
+    });
+    expect(falhas(comCache)).toHaveLength(1);
+    expect(falhas(comCache)[0]).toMatch(/^Preços só para quem entrou: /);
+    const semFuncao = await conferir((site) => {
+      delete site['GET /api/cliente/precos'];
+    });
+    expect(falhas(semFuncao)[0]).toMatch(/^Preços só para quem entrou: respondeu 404 sem JSON: a rota dos preços não está no ar/);
+    expect((await conferir()).find((c) => c.item === 'Preços só para quem entrou')?.detalhe).toBe('os preços só saem com a sessão do cliente (401 sem ela, sem cache)');
+  });
+
   it('a área do cliente sem o banco ligado ainda conta como no ar (as Functions respondem dizendo o que falta)', async () => {
     const lista = await conferir((site) => {
       site['GET /api/cliente/conta'] = { status: 500, cabecalhos: { ...JSON_, 'cache-control': 'no-store' }, corpo: JSON.stringify({ erro: 'configuracao', mensagem: 'Falta configurar na Cloudflare: DB.' }) };
````

- [ ] **Passo 2: rode e veja falhar**

```bash
npx vitest run scripts/conferir src/lib/clientes/sem-preco-no-navegador.test.ts
```

Esperado: `Test Files  1 failed | 1 passed (2)` e `Tests  2 failed | 29 passed (31)`. A guarda do navegador já passa (o código de hoje não guarda preço); falham os testes da conferência nova.

- [ ] **Passo 3: implemente a conferência**

Os documentos citam quantas conferências o script faz, e `scripts/documentos.test.ts` confere essa conta: por isso os números nos documentos mudam na mesma tarefa.

Aplique com `git apply`:

````diff
diff --git a/scripts/conferir/conferir.ts b/scripts/conferir/conferir.ts
index b87c2f0..107ab21 100644
--- a/scripts/conferir/conferir.ts
+++ b/scripts/conferir/conferir.ts
@@ -169,6 +169,19 @@ const CONFERENCIAS: [string, Conferir][] = [
       return erros.length > 0 ? erros : 'a conta do cliente só abre com a sessão dele (401 sem ela)';
     },
   ],
+  [
+    'Preços só para quem entrou',
+    async ({ pedir }) => {
+      // GET /api/cliente/precos (fase 8b3): sem a sessão do cliente é 401, sem cache e sem preço, com a área ligada ou não. Um 404 ou um
+      // HTML aqui quer dizer que a Function não subiu.
+      const r = await pedir('/api/cliente/precos');
+      const corpo = (await r.json().catch(() => null)) as { erro?: string } | null;
+      if (!corpo) return [`respondeu ${r.status} sem JSON: a rota dos preços não está no ar (confira functions/api/cliente/precos.ts)`];
+      if (r.status !== 401 || corpo.erro !== 'nao-autenticado') return [`respondeu ${r.status} (${corpo.erro ?? 'sem código'}), esperado 401 nao-autenticado`];
+      const erros = cache(r, 'no-store');
+      return erros.length > 0 ? erros : 'os preços só saem com a sessão do cliente (401 sem ela, sem cache)';
+    },
+  ],
   [
     'Variáveis do painel na Cloudflare',
     async ({ pedir }) => {
````

````diff
diff --git a/docs/operacao.md b/docs/operacao.md
index 3b7ffd7..1dce749 100644
--- a/docs/operacao.md
+++ b/docs/operacao.md
@@ -141,9 +141,9 @@ Se o `SITE_URL` não for o endereço real do site, o `npm run conferir` (2.6) ac
 npm run conferir -- https://<projeto>.pages.dev
 ```
 
-Tem de terminar em **"15 de 15 conferências passaram."**
+Tem de terminar em **"16 de 16 conferências passaram."**
 - Se "Variáveis do painel na Cloudflare" falhar, a mensagem diz quais faltam.
-- Se "API (Pages Functions)", "API da tela Clientes" ou "API da área do cliente" falhar com 404, as Functions não foram publicadas: confira se a pasta `functions/` (com as subpastas `functions/api/clientes/` e `functions/api/cliente/`) está no repositório e o log do build.
+- Se "API (Pages Functions)", "API da tela Clientes", "API da área do cliente" ou "Preços só para quem entrou" falhar com 404, as Functions não foram publicadas: confira se a pasta `functions/` (com as subpastas `functions/api/clientes/` e `functions/api/cliente/`) está no repositório e o log do build.
 - Se só "Navegação entre páginas (segmentos do Next)" falhar, o site funciona (cada clique carrega a página inteira, um pouco mais devagar): anote e siga; quem cuida do código vê depois.
 
 ### 2.7 Entrar no painel
@@ -243,7 +243,7 @@ Quando o token vence, o painel não abre: mostra "Não foi possível abrir o pai
    - Se o DNS do domínio estiver na Cloudflare, a Cloudflare cria o registro sozinha.
    - Se estiver em outro lugar, crie no provedor o registro **CNAME** que a Cloudflare mostrar (`catalogo` → `<projeto>.pages.dev`) e espere a verificação (de minutos a horas).
 2. Troque `SITE_URL` (Production e Preview) pelo endereço novo, com `https://`, e use **Retry deployment**: os QR codes e os botões de pedido dos PDFs, o sitemap e as prévias dos links passam a usar o domínio.
-3. `npm run conferir -- https://catalogo.pacce.com.br` tem de dar 15 de 15.
+3. `npm run conferir -- https://catalogo.pacce.com.br` tem de dar 16 de 16.
 4. No painel, entre de novo (a sessão é por endereço).
 5. **Regra contra tentativas em rajada** (só com a zona do domínio na Cloudflare): **Security** → **WAF** → **Rate limiting rules** → **Create rule**:
    - *If incoming requests match:* **URI Path** *equals* `/api/login`;
````

````diff
diff --git a/README.md b/README.md
index 4f6a811..5460fc8 100644
--- a/README.md
+++ b/README.md
@@ -64,7 +64,7 @@ Abra `http://127.0.0.1:4175/admin` e entre com essa senha. `PAINEL_CONTEUDO=scri
 | `npm run servir` | serve `out/` na porta 4173 |
 | `npm run painel:local` | painel e API locais, com GitHub de mentira, na porta 4175 (exige `PAINEL_SENHA`) |
 | `npm run gerar-hash-senha` | gera o `ADMIN_SENHA_HASH` a partir da senha do painel ([Operação](docs/operacao.md#5-trocar-a-senha-do-painel)) |
-| `npm run conferir -- <url>` | confere o site publicado, só lendo (cabeçalhos, páginas, navegação, versão, preços fora do site, PDF, API do painel, da tela Clientes e da área do cliente): 15 conferências |
+| `npm run conferir -- <url>` | confere o site publicado, só lendo (cabeçalhos, páginas, navegação, versão, preços fora do site, PDF, API do painel, da tela Clientes e da área do cliente, e os preços só para quem entrou): 16 conferências |
 | `npm run guia:capturas` | refaz as imagens do guia do painel (depois de `npm run build:teste`) |
 | `npm run logos` | refaz os logos de `public/marca`, o ícone do site e o `favicon.ico` a partir do PDF do logo (`assets/marca/logo-pacce.pdf`) |
 | `npm run importar` | a importação do protótipo (fase 1; não roda de novo) |
````

- [ ] **Passo 4: rode e veja passar**

```bash
npx tsc --noEmit
npx vitest run scripts/conferir src/lib/clientes/sem-preco-no-navegador.test.ts
npx vitest run
```

Esperado: `tsc` sem saída; `Test Files  2 passed (2)` e `Tests  31 passed (31)`; na suíte inteira, `Test Files  200 passed (200)` e `Tests  1892 passed (1892)`.

- [ ] **Passo 5: as guardas de `out/` e dos PDFs (ponta a ponta)**

Estes testes leem o `out/` do build de teste. Substitua `e2e/precos-fora-do-site.spec.ts` (aplique com `git apply`):

````diff
diff --git a/e2e/precos-fora-do-site.spec.ts b/e2e/precos-fora-do-site.spec.ts
index cfde9ce..2a985ac 100644
--- a/e2e/precos-fora-do-site.spec.ts
+++ b/e2e/precos-fora-do-site.spec.ts
@@ -1,6 +1,8 @@
 import fs from 'node:fs';
 import path from 'node:path';
 import { expect, test } from '@playwright/test';
+import { formatarReais } from '../src/lib/precos/dinheiro';
+import { lerPdf } from '../scripts/pdf/ler-pdf';
 
 /**
  * A cópia fixa do conteúdo (`scripts/fixtures/conteudo-inicial/precos.json`) tem um preço-sentinela de R$ 98.765,43
@@ -13,6 +15,13 @@ function arquivos(pasta: string): string[] {
   return (fs.readdirSync(pasta, { recursive: true }) as string[]).map((a) => path.join(pasta, a)).filter((a) => fs.statSync(a).isFile());
 }
 
+function precosDaCopiaFixa(): number[] {
+  const fixo = JSON.parse(fs.readFileSync('scripts/fixtures/conteudo-inicial/precos.json', 'utf8')) as {
+    precos: Record<string, Record<string, Record<string, number>>>;
+  };
+  return Object.values(fixo.precos).flatMap((itens) => Object.values(itens).flatMap((categorias) => Object.values(categorias)));
+}
+
 test('nenhum arquivo do out/ traz o preço-sentinela da cópia fixa', ({}, testInfo) => {
   test.skip(testInfo.project.name !== 'desktop', 'Lê o disco: basta uma vez.');
   const fixo = JSON.parse(fs.readFileSync('scripts/fixtures/conteudo-inicial/precos.json', 'utf8'));
@@ -26,6 +35,32 @@ test('nenhum arquivo do out/ traz o preço-sentinela da cópia fixa', ({}, testI
   expect(comSentinela).toEqual([]);
 });
 
+test('nenhum arquivo do out/ traz um preço da cópia fixa escrito como o site escreve ("R$ 7,80")', ({}, testInfo) => {
+  test.skip(testInfo.project.name !== 'desktop', 'Lê o disco: basta uma vez.');
+  const escritos = [...new Set(precosDaCopiaFixa())].map((centavos) => `R$ ${formatarReais(centavos)}`);
+  expect(escritos.length).toBeGreaterThan(10);
+  const comPreco = arquivos('out').filter((a) => {
+    const texto = fs.readFileSync(a).toString('utf8');
+    return escritos.some((s) => texto.includes(s));
+  });
+  expect(comPreco).toEqual([]);
+});
+
+test('nenhum PDF tem preço: nem "R$" nem os valores da cópia fixa (o texto de cada página é lido de verdade)', async ({}, testInfo) => {
+  test.skip(testInfo.project.name !== 'desktop', 'Lê o disco: basta uma vez.');
+  const pdfs = arquivos('out').filter((a) => a.endsWith('.pdf'));
+  expect(pdfs.length).toBeGreaterThanOrEqual(3);
+  const escritos = [...new Set(precosDaCopiaFixa())].map((centavos) => `R$ ${formatarReais(centavos)}`);
+  for (const pdf of pdfs) {
+    const lido = await lerPdf(new Uint8Array(fs.readFileSync(pdf)));
+    const texto = lido.paginas.join('\n');
+    // Se a leitura falhasse e devolvesse vazio, a conferência passaria à toa: o texto tem de ter o catálogo.
+    expect(texto.length, path.basename(pdf)).toBeGreaterThan(500);
+    expect(texto, path.basename(pdf)).not.toContain('R$');
+    for (const proibido of [...SENTINELA, ...escritos]) expect(texto, `${path.basename(pdf)}: ${proibido}`).not.toContain(proibido);
+  }
+});
+
 test('o site não serve o arquivo de preços', async ({ request }, testInfo) => {
   test.skip(testInfo.project.name !== 'desktop', 'Basta uma vez.');
   for (const caminho of ['/precos.json', '/content/precos.json']) expect((await request.get(caminho)).status(), caminho).toBe(404);
````

Gere o site de teste e rode só este arquivo:

```bash
npx tsc --noEmit
npm run build:teste
npx playwright test e2e/precos-fora-do-site.spec.ts --project=desktop
```

Esperado: `tsc` sem saída; o build termina com `Índices prontos: catalogo.json com 12 produtos e 3 PDFs, e versao.json.`; `4 passed` (o projeto `celular` não roda estes quatro: eles só leem o disco).

- [ ] **Passo 6: commit**

```bash
git add -A
git commit -m "feat: guardas de vazamento dos preços (nada no navegador, nada em out/ nem nos PDFs) e a 16ª conferência do site no ar"
```

---

### Task 8: ponta a ponta dos preços

O fluxo todo, com o painel local, o banco, o Resend e o Turnstile de mentira, sobre o `out/` do build de teste:
- **Lojista:** cadastrado pelo painel, entra com o código, e vê os preços de Lojista na planilha (com "Preço un.", "Valor" e "sob consulta"), na lista de um eixo e sem eixos; monta o pedido com os valores; vê "Dados da sua conta"; e a mensagem do WhatsApp sai com os dados da conta e os valores, sem a categoria. Em 390 e 320 px, nada passa da tela.
- **Atacado:** cadastrado pelo painel, vê os preços de Atacado; o item que só tem preço de Lojista fica "sob consulta"; a resposta de `GET /api/cliente/precos` não diz a categoria e vem com `private, no-store`; bloquear no painel tira todos os valores.
- **Anônimo:** nenhuma página mostra preço, "sob consulta" nem coluna de preço.
- Os clientes de preços são cadastrados pelo painel, com e-mails próprios, porque um e-mail só pede 5 códigos por hora (spec §7.6).

**Arquivos:**
- Testes: modificar `e2e/painel/area-do-cliente.spec.ts`, `e2e/area-do-cliente.spec.ts`

**Interfaces:**
- Consome: o site e a API de verdade no servidor local do painel; `interceptarSaidas`, `linksAbertos`, `preencherAteValer` e `semViolacoesGraves` (`e2e/apoio-pedido.ts`); `entrarNoPainel`.
- Produz: os três testes novos de preços (dois no `painel`, um nos projetos `desktop` e `celular`).

Esta task só tem testes: o código já existe, então não há vermelho. Se algum teste falhar, o defeito está nas Tasks 1 a 6.

- [ ] **Passo 1: escreva os testes**

Aplique com `git apply`:

````diff
diff --git a/e2e/painel/area-do-cliente.spec.ts b/e2e/painel/area-do-cliente.spec.ts
index e5faa45..353bbd9 100644
--- a/e2e/painel/area-do-cliente.spec.ts
+++ b/e2e/painel/area-do-cliente.spec.ts
@@ -1,10 +1,11 @@
 import AxeBuilder from '@axe-core/playwright';
 import { expect, test, type APIRequestContext, type Page } from '@playwright/test';
+import { interceptarSaidas, linksAbertos, preencherAteValer, semViolacoesGraves } from '../apoio-pedido';
 import { entrarNoPainel, ipDeTeste } from './telas/apoio-telas';
 
 // O site e a API no servidor do painel (o das telas tem a tela Clientes, que conta os pedidos pendentes), com o banco, o Resend e o
 // Turnstile de mentira (o build de teste liga a área do cliente).
-test.use({ extraHTTPHeaders: ipDeTeste(51) });
+test.use({ extraHTTPHeaders: ipDeTeste(51), timezoneId: 'America/Sao_Paulo' });
 test.describe.configure({ mode: 'serial' });
 
 const EMAIL = 'compras@ponta-a-ponta-cliente.test';
@@ -40,14 +41,14 @@ async function semViolacoes(page: Page) {
   expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
 }
 
-async function entrarNoSite(page: Page, request: APIRequestContext) {
+async function entrarNoSite(page: Page, request: APIRequestContext, email = EMAIL) {
   const caixaAntes = ((await (await request.get('/__teste/emails')).json()) as EmailNaCaixa[]).length;
   await page.goto('/entrar');
-  await page.getByLabel('E-mail').fill(EMAIL);
+  await page.getByLabel('E-mail').fill(email);
   await page.getByRole('button', { name: 'Enviar código' }).click();
   await expect(page.getByRole('heading', { name: 'Digite o código' })).toBeVisible();
   await expect.poll(async () => ((await (await request.get('/__teste/emails')).json()) as EmailNaCaixa[]).length).toBeGreaterThan(caixaAntes);
-  await page.getByLabel('Código de 6 números').fill(await ultimoCodigo(request, EMAIL));
+  await page.getByLabel('Código de 6 números').fill(await ultimoCodigo(request, email));
   await page.getByRole('button', { name: 'Entrar' }).click();
   await expect(page).toHaveURL(/\/conta$/);
 }
@@ -109,3 +110,183 @@ test('excluir a própria conta apaga tudo e volta para o início, sem a conta no
   await entrarNoPainel(page, '/admin/clientes');
   await expect(page.getByRole('region', { name: /Clientes cadastrados/ }).getByRole('button', { name: /Agropecuária Ponta a Ponta Ltda/ })).toHaveCount(0);
 });
+
+// ---- Preços para quem entrou (fase 8b3) ----
+// Dois clientes novos, cadastrados pelo painel (a Lojista e a Atacado), cada um com o seu e-mail: o cliente de cima já usou os códigos
+// que o e-mail dele pode pedir por hora. Os preços são os de `scripts/fixtures/conteudo-inicial/precos.json`.
+
+const EMAIL_LOJISTA = 'precos-lojista@ponta-a-ponta-cliente.test';
+const EMAIL_ATACADO = 'precos-atacado@ponta-a-ponta-cliente.test';
+
+/** Cadastra um cliente ativo pelo painel (o mesmo que a tela Clientes faz) e devolve o id dele. */
+async function cadastrarPeloPainel(page: Page, razaoSocial: string, email: string, categoria: 'lojista' | 'atacado'): Promise<number> {
+  await entrarNoPainel(page, '/admin/clientes');
+  const dados = {
+    razaoSocial,
+    nomeFantasia: '',
+    cnpj: '11.444.777/0001-61',
+    contato: 'Carla Dias',
+    email,
+    cep: '89665-000',
+    rua: 'Rua Fortunato Melotto',
+    numero: '297',
+    complemento: '',
+    bairro: 'Centro',
+    cidade: 'Capinzal',
+    uf: 'SC',
+  };
+  const resposta = await page.evaluate(
+    async (corpo) => {
+      const r = await fetch('/api/clientes/salvar', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(corpo) });
+      return { status: r.status, corpo: (await r.json()) as { cliente: { id: number } } };
+    },
+    { dados, categoria },
+  );
+  expect(resposta.status).toBe(200);
+  return resposta.corpo.cliente.id;
+}
+
+async function excluirPeloPainel(page: Page, id: number) {
+  await entrarNoPainel(page, '/admin/clientes');
+  const status = await page.evaluate(
+    async (corpo) => (await fetch('/api/clientes/excluir', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(corpo) })).status,
+    { id },
+  );
+  expect(status).toBe(204);
+}
+
+const gradeDe = (page: Page) => page.getByRole('region', { name: 'Grade de pedido' });
+const larguraDoDocumento = (page: Page) => page.evaluate(() => document.documentElement.scrollWidth);
+
+test('Lojista: vê os preços de Lojista na planilha, na lista e sem eixos; monta o pedido com valores e manda a mensagem do WhatsApp', async ({ page, request }) => {
+  const id = await cadastrarPeloPainel(page, 'Loja Preços Um Ltda', EMAIL_LOJISTA, 'lojista');
+  await interceptarSaidas(page);
+  await entrarNoSite(page, request, EMAIL_LOJISTA);
+
+  // Dois eixos, no computador: a planilha ganha "Preço un." e "Valor".
+  await page.goto('/p/coleira-dupla-de-polipropileno');
+  let grade = gradeDe(page);
+  const planilha = grade.getByRole('table', { name: 'Planilha: Tamanho × Cor' });
+  const linha = (rotulo: string) => planilha.getByRole('row').filter({ has: page.getByRole('rowheader', { name: rotulo, exact: true }) });
+  const celula = (nome: string) => planilha.getByRole('textbox', { name: nome, exact: true });
+  await expect(planilha.getByRole('columnheader', { name: 'Preço un.' })).toBeVisible();
+  await expect(linha('Nº 02')).toContainText('R$ 7,80');
+  await expect(linha('Nº 03')).toContainText('R$ 8,20');
+  await expect(linha('Nº 07')).toContainText('sob consulta');
+  await preencherAteValer(celula('Nº 02, Preto'), '10', grade.getByRole('button', { name: 'Adicionar ao pedido (10 un.)' }));
+  await expect(linha('Nº 02')).toContainText('R$ 78,00');
+  await celula('Nº 03, Azul').fill('5');
+  await expect(grade).toContainText('Total desta grade: 15 un. · R$ 119,00');
+  await celula('Nº 07, Preto').fill('2');
+  await expect(grade).toContainText('Total desta grade: 17 un. · R$ 119,00 + itens sob consulta');
+  await semViolacoesGraves(page);
+  await grade.getByRole('button', { name: 'Adicionar ao pedido (17 un.)' }).click();
+  await expect(grade.getByRole('status')).toContainText('Adicionado ✓');
+
+  // Um eixo (a cinta): o preço ao lado da ref.
+  await page.goto('/p/cinto-para-carpinteiro-couro-cromo');
+  grade = gradeDe(page);
+  await expect(grade.getByRole('listitem').filter({ hasText: 'Polipropileno' })).toContainText('Ref. 1727 · R$ 79,00/un.');
+  await expect(grade.getByRole('listitem').filter({ hasText: 'Couro' })).toContainText('Ref. 1690 · R$ 89,00/un.');
+  const adicionarCinto = grade.getByRole('button', { name: 'Adicionar ao pedido (6 un.)' });
+  await preencherAteValer(grade.getByRole('textbox', { name: 'Couro' }), '6', adicionarCinto);
+  await expect(grade).toContainText('Total desta grade: 6 un. · R$ 534,00');
+  await adicionarCinto.click();
+
+  // Sem eixos: o preço junto da quantidade.
+  await page.goto('/p/cinto-para-eletricista-em-couro-cromo');
+  grade = gradeDe(page);
+  await expect(grade.getByText('R$ 95,00/un.')).toBeVisible();
+  const adicionarEletricista = grade.getByRole('button', { name: 'Adicionar ao pedido (3 un.)' });
+  await preencherAteValer(grade.getByRole('textbox', { name: 'Quantidade' }), '3', adicionarEletricista);
+  await expect(grade).toContainText('Total desta grade: 3 un. · R$ 285,00');
+  await adicionarEletricista.click();
+
+  // O pedido: valores por linha, subtotais, total e os dados da conta (só para ler).
+  await page.goto('/pedido');
+  await expect(page.getByRole('heading', { name: 'Dados da sua conta', level: 2 })).toBeVisible();
+  const principal = page.getByRole('main');
+  await expect(principal).toContainText('10 × R$ 7,80 = R$ 78,00');
+  await expect(principal).toContainText('5 × R$ 8,20 = R$ 41,00');
+  await expect(principal).toContainText('2 un. · preço sob consulta');
+  await expect(principal).toContainText('Subtotal: 17 un. · R$ 119,00 + itens sob consulta');
+  await expect(principal).toContainText('6 × R$ 89,00 = R$ 534,00');
+  await expect(principal).toContainText('3 × R$ 95,00 = R$ 285,00');
+  await expect(principal).toContainText('Total: R$ 938,00 + itens sob consulta');
+  await expect(principal).toContainText('Loja Preços Um Ltda');
+  await expect(principal.getByRole('link', { name: 'Alterar em Minha conta' })).toHaveAttribute('href', '/conta');
+  await expect(principal.getByLabel('Nome da loja ou razão social')).toHaveCount(0);
+  await semViolacoesGraves(page);
+
+  // A mensagem do WhatsApp sai com os dados da conta e os valores, sem a categoria.
+  await principal.getByLabel('Observações (opcional)').fill('entregar na terça');
+  await principal.getByRole('button', { name: 'Enviar pelo WhatsApp' }).click();
+  await expect.poll(async () => (await linksAbertos(page)).length).toBe(1);
+  const mensagem = decodeURIComponent((await linksAbertos(page))[0].split('?text=')[1]);
+  expect(mensagem).toMatch(/^\*PEDIDO · Pacce Coleiras\*\nGerado em \d\d\/\d\d\/\d{4} \d\d:\d\d pelo catálogo online\n/);
+  expect(mensagem).toContain('Loja: Loja Preços Um Ltda · CNPJ 11.444.777/0001-61\nCidade: Capinzal/SC · Contato: Carla Dias');
+  expect(mensagem).toContain('Nº 02 (Ref. 1593): Preto 10\n  10 un. × R$ 7,80 = R$ 78,00');
+  expect(mensagem).toContain('Nº 07 (Ref. 1598): Preto 2\n  2 un. · preço sob consulta');
+  expect(mensagem).toContain('Subtotal: 17 un. · R$ 119,00 + itens sob consulta');
+  expect(mensagem).toContain('Couro (Ref. 1690): 6 un. × R$ 89,00 = R$ 534,00');
+  expect(mensagem).toContain('Quantidade: 3 un. × R$ 95,00 = R$ 285,00');
+  expect(mensagem).toContain('*Total: 26 un. em 3 produtos · R$ 938,00 + itens sob consulta*');
+  expect(mensagem).toContain('Obs.: entregar na terça');
+  expect(mensagem).not.toMatch(/lojista|atacado|categoria/i);
+
+  // No celular: a sanfona leva o preço ao lado da medida, e nada passa da tela, nem a barra de total nem o pedido.
+  for (const largura of [390, 320]) {
+    await page.setViewportSize({ width: largura, height: 800 });
+    await page.goto('/p/coleira-dupla-de-polipropileno');
+    await expect(page.getByText('R$ 7,80/un.').filter({ visible: true }).first()).toBeVisible();
+    await expect(page.getByText('Total desta grade:')).toContainText('17 un. · R$ 119,00 + itens sob consulta');
+    expect(await larguraDoDocumento(page), `produto em ${largura} px`).toBeLessThanOrEqual(largura);
+    await page.goto('/pedido');
+    await expect(page.getByRole('main')).toContainText('Total: R$ 938,00 + itens sob consulta');
+    expect(await larguraDoDocumento(page), `pedido em ${largura} px`).toBeLessThanOrEqual(largura);
+  }
+  await excluirPeloPainel(page, id);
+});
+
+test('Atacado: vê os preços de Atacado, o que só tem preço de Lojista fica "sob consulta", a resposta não diz a categoria e bloquear tira os preços', async ({ page, request }) => {
+  const id = await cadastrarPeloPainel(page, 'Loja Preços Dois Ltda', EMAIL_ATACADO, 'atacado');
+  await entrarNoSite(page, request, EMAIL_ATACADO);
+
+  const resposta = page.waitForResponse((r) => new URL(r.url()).pathname === '/api/cliente/precos');
+  await page.goto('/p/coleira-dupla-de-polipropileno');
+  const precos = await resposta;
+  expect([precos.status(), precos.headers()['cache-control']]).toEqual([200, 'private, no-store']);
+  const texto = await precos.text();
+  expect(texto).not.toMatch(/lojista|atacado|categoria/i);
+  expect(JSON.parse(texto)['coleira-dupla-de-polipropileno']['n-02']).toBe(690);
+
+  const grade = gradeDe(page);
+  const planilha = grade.getByRole('table', { name: 'Planilha: Tamanho × Cor' });
+  await expect(planilha.getByRole('row').filter({ has: page.getByRole('rowheader', { name: 'Nº 02', exact: true }) })).toContainText('R$ 6,90');
+  await planilha.getByRole('textbox', { name: 'Nº 02, Preto', exact: true }).fill('10');
+  await expect(grade).toContainText('Total desta grade: 10 un. · R$ 69,00');
+  await grade.getByRole('button', { name: 'Adicionar ao pedido (10 un.)' }).click();
+
+  // O cinto sem eixos só tem preço de Lojista na cópia fixa: para o Atacado, "sob consulta".
+  await page.goto('/p/cinto-para-eletricista-em-couro-cromo');
+  const cinto = gradeDe(page);
+  await expect(cinto.getByText('sob consulta')).toBeVisible();
+  const adicionar = cinto.getByRole('button', { name: 'Adicionar ao pedido (3 un.)' });
+  await preencherAteValer(cinto.getByRole('textbox', { name: 'Quantidade' }), '3', adicionar);
+  await expect(cinto).toContainText('Total desta grade: 3 un. · sob consulta');
+  await adicionar.click();
+  await page.goto('/pedido');
+  await expect(page.getByRole('main')).toContainText('Total: R$ 69,00 + itens sob consulta');
+  await expect(page.getByRole('main')).toContainText('3 un. · preço sob consulta');
+
+  // Bloquear no painel derruba a sessão: a página volta a ser a de quem não entrou, sem nenhum valor.
+  await entrarNoPainel(page, '/admin/clientes');
+  await page.getByRole('region', { name: /Clientes cadastrados/ }).getByRole('button', { name: /Loja Preços Dois Ltda/ }).click();
+  await page.getByRole('button', { name: 'Bloquear acesso' }).click();
+  await expect(page.getByText(/bloqueado: não entra mais no site/)).toBeVisible();
+  await page.goto('/pedido');
+  await expect(page.getByRole('banner').getByRole('link', { name: 'Entrar' }).filter({ visible: true })).toBeVisible();
+  await expect(page.getByRole('heading', { name: 'Dados da loja', level: 2 })).toBeVisible();
+  expect(await page.getByRole('main').innerText()).not.toMatch(/R\$|sob consulta/);
+  await excluirPeloPainel(page, id);
+});
````

````diff
diff --git a/e2e/area-do-cliente.spec.ts b/e2e/area-do-cliente.spec.ts
index 8f4c3e5..0e4d1b4 100644
--- a/e2e/area-do-cliente.spec.ts
+++ b/e2e/area-do-cliente.spec.ts
@@ -22,6 +22,18 @@ test('o visitante anônimo não faz nenhuma chamada à API, nem na página do pr
   expect(chamadas).toEqual([]);
 });
 
+test('o visitante anônimo não vê preço nenhum, nem "sob consulta", nem a coluna de preços (produto com grade, sem eixos e pedido)', async ({ page }) => {
+  for (const caminho of ['/p/coleira-dupla-de-polipropileno', '/p/cinto-para-carpinteiro-couro-cromo', '/p/cinto-para-eletricista-em-couro-cromo', '/pedido']) {
+    await page.goto(caminho);
+    await expect(page.getByRole('main')).toBeVisible();
+    // Espera hidratar: a página do produto carrega a grade; a do pedido, o aviso de pedido vazio.
+    await expect(page.getByRole('link', { name: /^Pedido/ }).first()).toBeVisible();
+    const texto = await page.locator('body').innerText();
+    expect(texto, caminho).not.toMatch(/R\$|sob consulta|Preço un\./);
+    expect(await page.getByRole('columnheader', { name: 'Valor' }).count(), caminho).toBe(0);
+  }
+});
+
 test('"Entrar" leva a /entrar, voltando para a página de onde saiu', async ({ page }) => {
   await page.goto('/p/coleira-dupla-de-polipropileno');
   await (await acesso(page)).getByRole('link', { name: 'Entrar' }).filter({ visible: true }).click();
````

- [ ] **Passo 2: rode os dois arquivos**

O `out/` do passo 5 da Task 7 serve (os dois testes não mudam o site). Se for uma sessão nova, rode antes `npm run build:teste`.

```bash
npx tsc --noEmit
npx playwright test e2e/painel/area-do-cliente.spec.ts --project=painel --workers=1
npx playwright test e2e/area-do-cliente.spec.ts --workers=4
```

Esperado: `tsc` sem saída; `6 passed` (os 4 testes da 8b2 e os 2 de preços); `18 passed` (9 testes em cada um dos projetos `desktop` e `celular`).

- [ ] **Passo 3: rode o e2e inteiro**

```bash
npx playwright test --workers=4
```

Esperado: `166 passed` e `43 skipped` (antes desta fase eram 160 passed e 41 skipped: os 6 passados e os 2 pulados a mais são os testes novos).

- [ ] **Passo 4: commit**

```bash
git add -A
git commit -m "test: ponta a ponta dos preços (Lojista e Atacado: planilha, lista, sem eixos, pedido, mensagem do WhatsApp, celular, categoria e bloqueio) e do visitante anônimo sem preço"
```

---

### Task 9: documentação, revisão e fechamento da fase

Os documentos passam a dizer o que o cliente vê e como conferir. A fase só fecha depois de uma revisão independente e do OK do João para o merge.
- **`docs/operacao.md`:** a seção 11.5 ("Conferir os preços para o cliente") com o passo a passo da conferência da §7.11, e o que o agente confere por fora.
- **`docs/guia-do-painel.md`:** o que o cliente vê, como os preços chegam a ele (junto com a publicação, no **No ar ✓**) e quando uma mudança de categoria ou um bloqueio valem.

**Arquivos:**
- Modificar: `docs/operacao.md`, `docs/guia-do-painel.md`

**Interfaces:**
- Consome: a conferência da §7.11 da spec, a ordem da seção 11.4 e a 16ª conferência (Task 7).
- Produz: a seção 11.5 de `docs/operacao.md`.

- [ ] **Passo 1: atualize os documentos**

Aplique com `git apply`:

````diff
diff --git a/docs/operacao.md b/docs/operacao.md
index 1dce749..9a716e5 100644
--- a/docs/operacao.md
+++ b/docs/operacao.md
@@ -315,7 +315,7 @@ O endereço `<projeto>.pages.dev` continua funcionando. Para mandar quem chega p
 
 ## 11. Área do cliente
 
-A área do cliente (fase 8 da spec) entra no ar em partes. Desde a fase 8b2, o site já tem as páginas de entrar, de pedir cadastro e de Minha conta, mas elas só aparecem depois do último passo da seção 11.4. Até lá, o site público continua igual.
+A área do cliente (fase 8 da spec) entra no ar em partes. Desde a fase 8b2, o site já tem as páginas de entrar, de pedir cadastro e de Minha conta; desde a 8b3, o cliente que entra vê os preços da categoria dele na página do produto, no pedido e na mensagem do WhatsApp. Tudo isso só aparece depois do último passo da seção 11.4. Até lá, o site público continua igual, e nenhum preço sai do servidor.
 
 ### 11.1 Banco dos clientes (D1)
 
@@ -383,6 +383,28 @@ A ordem importa: cada passo depende do anterior, e o último é o que faz o "Ent
 4. Bloqueie no painel: Minha conta volta para Entrar. Desbloqueie.
 5. Exclua a conta em Minha conta.
 6. Rode o `npm run conferir`: tudo certo.
+7. Faça a conferência dos preços (seção 11.5).
+
+### 11.5 Conferir os preços para o cliente
+
+Faça com um e-mail seu e o WhatsApp da loja. **O pedido de teste chega de verdade à loja:** avise quem atende que é um teste.
+
+**Antes:** na tela **Preços**, o produto de teste precisa ter preço nas duas categorias, e um tamanho sem preço em alguma delas (para ver o "sob consulta"). Os preços chegam ao cliente junto com a publicação: um preço publicado agora só aparece para o cliente depois do **No ar ✓**, porque o site e o servidor dos preços são publicados juntos.
+
+1. Peça cadastro em `/cadastro` com o seu e-mail e aprove no painel como **Lojista** (passos 1 e 2 da conferência da seção 11.4).
+2. Entre em `/entrar` e abra o produto de teste:
+   - a planilha (ou a lista, ou a sanfona no celular) mostra o preço de cada tamanho;
+   - ao digitar quantidades, aparecem o valor de cada linha e o total em reais na barra de baixo;
+   - um tamanho sem preço diz "sob consulta", e o total ganha "+ itens sob consulta".
+3. Adicione ao pedido e abra o **Pedido**: "Dados da sua conta" mostra os dados do cadastro, e cada produto mostra "quantidade × preço = valor", o subtotal e o total.
+4. Toque em **Enviar pelo WhatsApp**: a mensagem sai com os dados da conta e os valores. Ela não diz "Lojista" nem "Atacado".
+5. No painel, na ficha do cliente, mude a categoria para **Atacado** e salve. Abra o pedido de novo: os preços são os de Atacado.
+6. **Bloqueie** o cliente: o site volta a ser o de quem não entrou, sem nenhum valor. **Desbloqueie**, entre de novo e **exclua** o cliente de teste.
+
+**O que o agente confere por fora,** sem precisar de você:
+- o `npm run conferir`: 16 de 16, inclusive "Preços só para quem entrou" (a rota dos preços responde 401 sem a sessão do cliente);
+- a página anônima não faz nenhuma chamada a `/api`, e nenhum arquivo do site nem o PDF tem preço;
+- o PageSpeed das páginas públicas continua com 90 ou mais em desempenho e acessibilidade.
 
 ## 12. Incidente com dados de clientes
 
````

````diff
diff --git a/docs/guia-do-painel.md b/docs/guia-do-painel.md
index af41000..0db46c7 100644
--- a/docs/guia-do-painel.md
+++ b/docs/guia-do-painel.md
@@ -160,7 +160,7 @@ O painel funciona no celular: o menu fica embaixo, e a pré-visualização abre
 
 ## 15. Preços
 
-Cada tamanho ou variante tem um preço em cada categoria, **Lojista** e **Atacado**. Os preços nunca aparecem no site público nem no PDF: quando a área do cliente entrar no ar, cada cliente vai ver só os da categoria dele.
+Cada tamanho ou variante tem um preço em cada categoria, **Lojista** e **Atacado**. Os preços nunca aparecem no site público nem no PDF: só o cliente que entrou (seção 16) vê os da categoria dele, na página do produto, no pedido e na mensagem do WhatsApp. Um tamanho sem preço aparece como "sob consulta".
 
 ![A tela Preços, com a busca, o filtro "Só sem preço", o botão de reajuste e um preço mudado, realçado, com o publicado riscado embaixo](guia-do-painel/15-precos.png)
 
@@ -177,7 +177,7 @@ Cada tamanho ou variante tem um preço em cada categoria, **Lojista** e **Atacad
 ![A janela Importar planilha, com três preços que mudam, os que ficam iguais e o aviso de uma linha ignorada](guia-do-painel/17-importar.png)
 
 - **Descartar alterações dos preços:** volta todos os preços aos publicados.
-- Os preços são publicados com o botão **Publicar**, como os produtos, e ficam no **Histórico** (dá para desfazer). Excluir um produto, ou um tamanho, tira o preço dele na mesma publicação.
+- Os preços são publicados com o botão **Publicar**, como os produtos, e ficam no **Histórico** (dá para desfazer). Eles chegam ao cliente junto com a publicação: quando aparecer **No ar ✓**, o cliente que abrir ou recarregar a página já vê os valores novos. Excluir um produto, ou um tamanho, tira o preço dele na mesma publicação.
 
 ## 16. Clientes
 
@@ -199,4 +199,5 @@ Os clientes que vão ver os preços no site ficam na tela **Clientes**. Tudo o q
 - **Bloquear acesso:** o cliente não entra mais no site, e quem estava dentro sai na hora. Os dados ficam guardados, e **Desbloquear acesso** devolve tudo como estava.
 - **Excluir cliente…:** apaga o cadastro na hora, sem como desfazer.
 - **Se o e-mail não sair** (limite do dia ou serviço fora do ar), a ação vale do mesmo jeito, e a tela avisa: "O e-mail não foi enviado; avise o cliente pelo WhatsApp."
+- **Mudar a categoria** vale na próxima vez que o cliente abrir o pedido ou recarregar a página. **Bloquear** tira os preços na hora.
 - **Antes de a área do cliente entrar no ar no site,** os clientes ainda não conseguem entrar. Dá para cadastrar e organizar a lista antes. Os e-mails levam o cliente à página `/entrar`, que só existe no site com a área do cliente: por isso o Resend só se liga depois dela (seção 11.2 da Operação). Enquanto os e-mails não estiverem ligados, a tela também avisa isso.
````

- [ ] **Passo 2: rode a verificação final**

```bash
npx tsc --noEmit
npx vitest run
npm run build:teste
npx playwright test --workers=4
```

Esperado: `tsc` sem saída; `Test Files  200 passed (200)` e `Tests  1892 passed (1892)`; o build termina em `Índices prontos: catalogo.json com 12 produtos e 3 PDFs, e versao.json.`; `166 passed` e `43 skipped`. Se um teste falhar por tempo, rode o arquivo dele de novo, sozinho.

Confira também que o que não devia mudar não mudou:

```bash
git diff --stat main -- package.json package-lock.json content
```

Esperado: nenhuma linha.

- [ ] **Passo 3: commit**

```bash
git add -A
git commit -m "docs: a conferência dos preços para o cliente (seção 11.5) e o que o cliente vê, no guia e na operação"
```

- [ ] **Passo 4: revisão independente**

Peça uma revisão do diff inteiro da branch (`git diff main...HEAD`) a um revisor independente (por exemplo, `superpowers:requesting-code-review` com o modelo mais capaz disponível), pedindo que:
- leia o diff inteiro e as especificações (§3, §6.6, §7.7, §7.14);
- procure o que o plano não exercita (casos limite, corridas, o que muda com a área desligada);
- reproduza cada achado antes de classificá-lo.

Os pontos que mais merecem olhar estão em "Foco da revisão". Nas fases anteriores a revisão achou defeitos reais que nenhum teste do plano cobria.

Corrija os achados importantes com um teste que falha antes e passa depois. **Corrija também os menores** (o João pede isso desde a 7a): cada um com o seu teste. Rode de novo `tsc`, a suíte e o e2e.

- [ ] **Passo 5: peça o OK do João e feche**

Diga ao João, em português simples, o que mudou, os números da suíte e do e2e, o que a revisão achou e como foi corrigido, e **peça o OK para o merge e o push** (o push publica o site; a área do cliente continua desligada).

Só com o OK:

```bash
git switch main
git merge --ff-only fase-8b3-precos-para-o-cliente
git push origin main
git branch -d fase-8b3-precos-para-o-cliente
```

Espere o build no ar (uns 80 segundos) e confira por fora:

```bash
curl -s https://catalogo-3yn.pages.dev/versao.json
NODE_OPTIONS=--use-system-ca npm run conferir -- https://catalogo-3yn.pages.dev
```

Esperado: o `versao.json` com o commit do merge e `16 de 16 conferências passaram.` (a 16ª diz "os preços só saem com a sessão do cliente (401 sem ela, sem cache)"). A página anônima continua sem nenhuma chamada a `/api`, e o site continua igual, sem "Entrar".

- [ ] **Passo 6: atualize a memória do projeto**

Registre o estado (8b3 no ar, área ainda desligada), os números e as lições da fase em `catalogo-8b-estado.md`, e o que falta ligar (o D1, o Resend e a chave pública, com a ordem da seção 11.4).

---

## Depois do merge: ligar a área do cliente e conferir (com o João)

A área do cliente só aparece para o público quando o João cadastra a chave pública do Turnstile, o último passo. **A ordem importa** (seção 11.4 de `docs/operacao.md`), e o agente guia cada etapa, uma por vez, sem nunca criar conta, banco, chave ou segredo, e sem receber segredo na conversa.

Hoje já estão feitos: a razão social e o CNPJ em Configurações, e o `CLIENTE_SEGREDO` e o `TURNSTILE_SECRET` (seção 11.3). **Faltam, nesta ordem:**

1. **O banco (seção 11.1).** Não depende de nada. Depois de criar o D1 e ligá-lo como `DB` em Produção, conferir no painel o que o banco de verdade faz: dois clientes com o mesmo e-mail (o segundo tem de ser recusado), bloquear e desbloquear, excluir. O agente confere por fora que a conferência continua verde e que a rota dos preços segue em 401 sem sessão.
2. **O Resend (seção 11.2), com o DNS de `pacce.com.br`.** É a etapa que depende do DNS. Só depois dela os e-mails de aprovação e de boas-vindas chegam (e eles levam à página `/entrar`, que só existe com a área ligada: por isso o Resend vem logo antes da chave pública).
3. **Por último, a chave pública `NEXT_PUBLIC_TURNSTILE_SITE_KEY`** (a Site Key que o João já tem anotada), em Produção, tipo *Text*, e **Retry deployment**. Ela vale no build: o site é gerado de novo com o "Entrar" no cabeçalho.
4. **A conferência de ponta a ponta com e-mails reais** (seções 11.4 e 11.5): pedir cadastro com um e-mail do João, aprovar como Lojista, entrar, ver os preços, mandar um pedido de teste ao WhatsApp da loja (avisando quem atende), mudar para Atacado, bloquear, desbloquear e excluir.

**O que o agente confere por fora em cada etapa:** `npm run conferir` (16 de 16), `versao.json`, a página anônima sem chamada a `/api`, nenhum preço em `out/` nem nos PDFs, e, depois da chave pública, o PageSpeed das páginas públicas (90 ou mais em desempenho e acessibilidade, que é o critério da spec).

**O que fica com o João:** criar o banco, o Resend e o DNS, cadastrar a chave pública, e fazer o pedido de teste no WhatsApp. Eventuais textos dos e-mails e da Política, a revisar com o advogado ou o contador da loja (spec §7.9), seguem pendentes.
