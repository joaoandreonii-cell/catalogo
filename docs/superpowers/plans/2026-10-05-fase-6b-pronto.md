# Fase 6b: o catálogo pronto para ir ao ar, plano de implementação

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

## Anotações do João

**Não há.** O plano da 6b devia começar pelo que o João anotou ao seguir o checklist de `docs/operacao.md` (seção 2): tempos, telas diferentes e mensagens reais. Em 05/10/2026 ele pediu para seguir sem elas: "ignore tudo o que for inputs do João, tome as decisões necessárias. Quero o catálogo pronto".

Por isso este plano:
- **trocou cada anotação por uma decisão com fonte** (Decisões 1 a 7): as telas, pela documentação oficial atual da Cloudflare e do GitHub; as mensagens do GitHub, pelas respostas documentadas e por uma resposta real da API; o 404 em cache, por um conserto que funciona com ou sem ele; o CPU, pela medida local e pela margem;
- **deixa no repositório tudo o que dá para fazer sem conta**, e deixa para o João só o que exige conta, senha ou aparelho;
- **junta o que só se confere com as contas reais num roteiro único**, com o resultado esperado de cada passo (a seção 2.9 nova de `docs/operacao.md`). O João o segue depois do merge, e nenhum passo pede código novo: se algo sair diferente, a seção 10 diz o que fazer.

---

**Goal:** Deixar o catálogo pronto para publicar. A fase entrega:
- as mensagens do GitHub calibradas pelas respostas documentadas, com o token sem permissão separado do token vencido;
- a foto recém-publicada que sai do "Processando" sozinha, sem depender de como a Cloudflare guarda um 404;
- o "Sair" que diz por que não saiu;
- o `npm run conferir` com 12 conferências: a navegação entre páginas e o PDF sem `Content-Length`;
- `docs/operacao.md` conferido com as telas atuais e com a conferência final (critérios de sucesso e aparelhos);
- a prova de que as Functions empacotam e respondem no runtime da Cloudflare (workerd), sem conta.

**Architecture:** Nada muda na forma do sistema: site estático no Cloudflare Pages, API nas Pages Functions (`functions/api/` → `src/lib/api/`), painel estático falando com a API. Mudam três coisas pequenas:
- **A central do painel guarda o commit que o site mostra** (`commitNoAr`, lido do `/versao.json` ao abrir e a cada consulta da espera). O painel pede as fotos publicadas com `?site=<commit>`: quando o site troca de versão, o endereço muda e a foto é pedida de novo. O site público continua pedindo o endereço sem parâmetro, que o painel nunca usa.
- **O cliente do GitHub ganha o tipo `sem-permissao`** (403 "Resource not accessible by …" e o erro `FORBIDDEN` do GraphQL) e leva a operação para o log em todo erro, inclusive nas respostas que não servem.
- **`scripts/documentos.test.ts` vigia mais duas coisas:** a contagem "N de N" do `npm run conferir` citada nos documentos e as mensagens citadas na tabela "Problemas comuns", que têm de existir no código.

**Tech Stack:** as versões das fases anteriores (Next.js 16.3.8, React 19.3.0, TypeScript 6.0.3, Tailwind CSS 4.3.3, zod 4.6.5, sharp 0.35.5, tsx 4.23.15, Vitest 5.0.3, Playwright 1.63.0, `@axe-core/playwright` 4.13.0). **Nenhuma dependência nova** e nenhum `npm install`. Só a conferência final usa `npx --yes wrangler@4.147.0`, fora do `package.json` (Decisão 7).

**Spec:** `docs/superpowers/specs/2026-10-01-catalogo-real-acessorios-design.md`. Esta fase fecha a seção 16, item 6 ("verificação final dos critérios de sucesso"):
- §4 (critérios de sucesso): o que dá para provar aqui, com a prova; o resto vira a conferência final de `docs/operacao.md` (2.9), com quem faz e o que tem de acontecer;
- §12 (erros): o token sem permissão ganha mensagem própria, e não "a conexão expirou";
- §13 (cabeçalhos): o cache de um ano em `/img/*` deixa de poder prender a foto recém-publicada no painel;
- §15 (documentos): as telas conferidas na documentação oficial atual;
- §17 (pendências de negócio): continuam em `docs/operacao.md` (2.10), com o WhatsApp como obrigatório antes de divulgar.

**Ponto de partida:** a `main` no merge `4446ea6`, mais o commit deste plano. As fases 1 a 6a estão integradas:
- 1238 testes unitários em 142 arquivos e `npm run typecheck` limpo;
- `npm run build` com 33 páginas e 3 PDFs (12, 8 e 6 páginas);
- `npx playwright test --workers=4` com 111 passando e 32 pulados.

Nesta máquina o Playwright só roda com `--workers=4`. Antes de todo ponta a ponta, as portas 4173, 4175 e 4176 têm de responder `000`.

**Como este plano foi conferido:** todo o código abaixo foi escrito e rodado numa cópia descartável da `main` e depois **refeito tarefa por tarefa, na ordem do plano**: os testes da tarefa (todos os novos falharam, com a mensagem que cada Expected cita), a implementação (todos passaram), o `tsc` e a suíte inteira. Os diffs do plano são os dessa cópia, tirados pelo `git`. Resultado:
- **Testes:** **1264 testes unitários em 142 arquivos** (1238 + 26) e `tsc` sem erros. No replay, a suíte inteira passou a cada tarefa: 1250, 1251, 1256, 1260 e 1264. Em rodadas com a máquina ocupada, `scripts/pdf/gerar.test.ts` e `TelaDeHistorico.test.tsx` estouraram os 20 s algumas vezes e passaram sozinhos (veja Global Constraints).
- **Builds:** `npm run build:teste` passou, e o `npm run build` saiu igual ao da `main`: 33 páginas, "Conteúdo válido: 16 produtos, 12 aviso(s)" e os PDFs de 12, 8 e 6 páginas (1,7 MB, 1,4 MB e 421 KB). Nenhum arquivo do site público, do conteúdo, das Functions ou do `package.json` mudou (Tarefa 6, passo 4).
- **Ponta a ponta:** **111 passando e 32 pulados** com `--workers=4`, como na `main`: o fluxo do painel que publica uma foto continua vendo o "Processando", agora no endereço com `?site=`.
- **Runtime da Cloudflare, sem conta** (`npx --yes wrangler@4.147.0`, Tarefa 6):
  - `pages functions build` empacotou as Functions: "✨ Compiled Worker successfully", um `index.js` de 57 KB;
  - `pages dev` rodou a API no workerd, com KV local e segredos de mentira: `/api/estado` sem sessão deu 401; a senha errada deu 401 em 1,13 s; a certa deu 204 com `ra_sessao=…; Max-Age=604800; Path=/; HttpOnly; Secure; SameSite=Strict`; o logout deu 204;
  - **uma resposta real do GitHub** para um token inválido virou 502 `github-token` ("A conexão com o GitHub expirou…") e, no log, a linha `Erro do GitHub em POST graphql: HTTP 401 (autenticacao) — Bad credentials`: a Decisão 4 conferida com o GitHub de verdade;
  - o `wrangler` respondeu o `HEAD` do PDF **sem `Content-Length`**, e o `npm run conferir` novo mediu baixando (1,7 MB). O de antes teria aprovado "1 KB";
  - o 404 de `/img/` saiu com `Cache-Control: no-store` (e com o `nosniff` do `/*`, então o `_headers` vale para o 404, mas o cache longo não). É a emulação; a Cloudflare de verdade pode ser diferente, e a Tarefa 3 torna isso indiferente;
  - `npm run conferir -- http://127.0.0.1:8788` deu 9 de 12. As 3 falhas são as esperadas fora da Cloudflare: os segmentos (build do Windows), o `versao.json` sem commit e o `SITE_URL`.
- **Mutações de sanidade** (estragar e ver algum teste falhar), todas pegas: uma mensagem da tabela "Problemas comuns" trocada no documento (1 teste); "11 de 11" no documento (1); o painel sem o `?site=` (6); o 403 de permissão tratado como token vencido (3).
- **A API do PageSpeed sem chave** respondeu `429` com cota zero ("Quota exceeded … limit 'Queries per day'", 05/10/2026): o Lighthouse do site publicado é medido no navegador (Decisão 6).

A cópia foi apagada; nada disso está na `main`.

**Fora desta fase (é do João, seguindo `docs/operacao.md` depois do merge; o agente nunca faz):**
- criar as contas, o repositório no GitHub, o token, os segredos, o KV e o projeto na Cloudflare (seção 2.1 a 2.6);
- entrar no painel e publicar (2.7 e 2.8);
- a conferência final (2.9): PageSpeed, tempos, custo, CPU e os testes em aparelho;
- confirmar o WhatsApp antes de divulgar (2.10).

O agente, depois, **só lê** o site publicado: `npm run conferir -- <url>` e o PageSpeed no navegador (seção "Depois do merge", no fim deste plano).

## Decisões desta fase

1. **A 6b segue sem as anotações do João** (pedido dele em 05/10/2026). O que elas trariam:
   - telas diferentes → Decisão 2;
   - o `npm run conferir` no site real e o 404 em cache → Decisão 3 (o conserto não depende do resultado);
   - o CPU do login → Decisão 5;
   - as linhas `Erro do GitHub em …` do log → Decisão 4;
   - os tempos e os aparelhos → a conferência final (2.9), que ele faz depois.
2. **As telas foram conferidas na documentação oficial**, que a Cloudflare e o GitHub mantêm em dia com o painel:
   - Cloudflare, "Git integration" (21/04/2026): **Workers & Pages** → **Create application** → **Pages** → **Connect to Git**, e os campos *Project name*, *Production branch*, *Framework preset*, *Build command*, *Build output directory*, *Root directory (advanced)* e *Environment variables*: **iguais** ao checklist;
   - Cloudflare, "Bindings" (25/06/2026): **Settings** → **Bindings** → **Add** → **KV namespace**, **Settings** → **Variables and Secrets** → **Add**, e o segredo pelo botão **Encrypt**: o checklist passa a citar os dois nomes (*Secret* e **Encrypt**);
   - Cloudflare, "KV get started" (25/08/2026): a página **Workers KV** → **Create instance** (o checklist dizia **Workers & Pages** → **KV** → **Create namespace**): **corrigido**;
   - Cloudflare, "Debugging and logging" (21/04/2026): o deploy → **View details** → **Functions**, e o log não é guardado: **corrigido** (o checklist pulava o *View details*);
   - Cloudflare, "Functions metrics" (21/04/2026): **Functions Metrics**, "CPU time per execution" e *Exceeded resources*: iguais;
   - Cloudflare, "Build image" (18/09/2026): a imagem v3 traz o Node 22.16.0 e lê o `NODE_VERSION`: igual;
   - GitHub, "Managing your personal access tokens" e "Setting a personal access token policy for your organization": os passos do token, o máximo de 366 dias da organização e a aprovação automática do Owner: iguais.
3. **O painel pede as fotos publicadas com `?site=<commit no ar>`** (os 12 primeiros caracteres do commit do `/versao.json`; sem ele, o commit do catálogo):
   - resolve o Minor da 6a ("Processando" que não some depois do "No ar ✓"): quando a publicação entra no ar, o commit muda, o endereço muda e o `<img>` tenta de novo;
   - resolve o 404 em cache **sem precisar saber** se a Cloudflare aplica o `_headers` ao 404 de `/img/*` (a documentação de 25/08/2026 não diz; na emulação do `wrangler`, o 404 saiu com `no-store`): um 404 guardado por um ano fica num endereço que ninguém pede de novo;
   - o site público continua pedindo `/img/…webp` sem parâmetro, e o painel nunca pede esse endereço, então não estraga a foto no site aberto no mesmo navegador;
   - com isso, a conferência "Fotos guardadas por um ano" do `npm run conferir` deixa de pedir uma foto inexistente (o 404 em cache não atrapalha mais nada).
4. **As mensagens do GitHub foram calibradas pelas respostas documentadas** (a branch protegida, que veio de memória, nem acontece num repositório privado de organização gratuita):
   - 401 `Bad credentials`: token vencido ou apagado ("A conexão com o GitHub expirou…", como antes);
   - 403 `Resource not accessible by personal access token` (ou `… by integration`), e o erro `FORBIDDEN` do GraphQL: **token sem a permissão** (por exemplo, *Contents* só de leitura). Antes virava "a conexão expirou", que manda renovar um token que não venceu;
   - o 403 de permissão leva para o log o cabeçalho `X-Accepted-GitHub-Permissions` (por exemplo, `contents=write`), que diz qual permissão falta;
   - os erros do GraphQL (que vêm com HTTP 200) vão para o log com o tipo e a mensagem;
   - toda linha `Erro do GitHub em …` diz a operação, inclusive nas respostas que não servem (o Minor do `github.ts:269` e mais sete lugares parecidos).
5. **CPU: fica o padrão de 10.000 iterações.** No Node, o PBKDF2 com 10.000 iterações gasta de 2 a 3 ms (medido na fase 5a), e os Workers usam a mesma WebCrypto nativa; o login fica bem abaixo dos 10 ms. A seção 9 de `docs/operacao.md` já diz como baixar as iterações, e a conferência final (2.9, item 7) manda olhar o **Functions Metrics** uma vez.
6. **PageSpeed no navegador, não em script:** a API do PageSpeed sem chave tem cota zero (429), e uma chave seria uma credencial. O item 1 da conferência final manda medir em `https://pagespeed.web.dev/` (celular) as 5 páginas públicas; pode ser o João ou o agente, pelo navegador, depois do deploy.
7. **`npx --yes wrangler@4.147.0` só na conferência final** (Tarefa 6), fora do `package.json`, como a Decisão 2 da 6a previa:
   - `pages functions build` prova que as Functions empacotam (o risco que a revisão da 6a apontou);
   - `pages dev` roda a API no workerd, o runtime da Cloudflare, com um KV local e segredos de mentira. Isso confere o login, a sessão e uma resposta real do GitHub para um token inválido.

Ficam para depois (sem prazo; veja "Notas para depois da fase 6"):
- os campos de medida e REF dos valores da grade ficam estreitos ao lado da pré-visualização (dá para usar);
- o servidor estático antigo (`scripts/servidor/estatico.ts`) confere a pasta só pelo prefixo do caminho (só serve localmente);
- o envio de foto em partes, sem `Content-Length`, só se exercita com `curl -H "Transfer-Encoding: chunked"` e o cookie de uma sessão (opcional).

## Global Constraints

- **Windows com Git Bash:** os comandos do plano são POSIX. Armadilhas desta máquina:
  - em *heredoc* ou `node -e` com aspas, as barras invertidas se perdem e um `'` solto quebra o comando inteiro. Arquivo com regex ou barras se escreve com a ferramenta de escrita do agente (`Write`/`Edit`), nunca com `cat <<EOF`;
  - os scripts do npm rodam no `cmd.exe`: variável na frente (`NOME=valor npm run …`) só funciona no Git Bash;
  - não use `sleep` longo; para esperar, rode em segundo plano.
- **Checagem de tipos:** rode `npm run typecheck` sem `| head` nem outro pipe, ou o código de saída se perde. O `tsc` lê `.next/types`: se ele reclamar de `.next/types/validator.ts`, rode um build antes.
- **Suíte unitária:** com a máquina ocupada, `scripts/pdf/gerar.test.ts` e `src/componentes/painel/TelaDeHistorico.test.tsx` às vezes estouram os 20 s. Se só eles falharem, rode o arquivo sozinho (`npx vitest run <arquivo>`): tem de passar. **Não aumente timeouts.**
- **Ponta a ponta:**
  - antes de **todo** `npx playwright test`, rode `for p in 4173 4175 4176; do curl -s -o /dev/null -w "$p %{http_code}\n" http://localhost:$p/; done`: os três têm de dar `000`. Se algum der `200`, ache o processo com `netstat -ano | grep ':<porta>'` e encerre com `taskkill //PID <pid> //F`;
  - o ponta a ponta exige `npm run build:teste` (o build da cópia fixa), refeito depois de qualquer mudança de tela;
  - **sempre `npx playwright test --workers=4`** (com 8 operários, o antivírus desta máquina estoura os tempos);
  - `e2e/pedido.spec.ts` ("início → grade de três produtos…") é intermitente: se falhar sozinho, rode de novo antes de investigar.
- **Chrome da extensão (conferência visual):** `localhost:4173` pode abrir outro sistema do João. Use `127.0.0.1` (4173, 4175 ou 4176), nunca `localhost`, e confira o título da aba.
- **Node ≥ 22** (`.nvmrc` = `22`). Versões fixas e exatas, com TypeScript **6.0.3 (nunca o 7)**. **Esta fase não adiciona nenhuma dependência**, não roda `npm install` e não muda o `package.json`. O `wrangler` só por `npx --yes wrangler@4.147.0`, na Tarefa 6. Se uma tarefa parecer exigir uma dependência, **pare e pergunte ao João**.
- **O agente nunca cria conta**, projeto na Cloudflare, repositório no GitHub, token, segredo nem KV, e nunca recebe senha ou token. Os segredos da Tarefa 6 são de mentira, gerados na hora, e não vão para arquivo nenhum.
- **Site 100% estático** (`output: 'export'`); o navegador **nunca** gera PDF.
- **`src/lib/api/` continua rodando nos Workers:** nada de `node:*`, `process`, `Buffer` nem `require` ali (o `independencia.test.ts` confere). `console.error` é das APIs da web e pode.
- **Nenhuma credencial, token ou conta real** no plano, nos testes, nos documentos ou nos commits; os valores dos testes são de mentira. **Nenhuma mensagem de erro, log ou documento** pode conter token, senha, hash ou segredo da sessão (há testes para isso). Os documentos usam `<projeto>`, `<organizacao>` e `catalogo.realacessoriosloja.com.br` como exemplo.
- **Nenhum preço** em lugar nenhum (spec §2).
- **Não altere `content/`** nem `scripts/fixtures/conteudo-inicial/`, e **nunca invente dado de produto**.
- **Termos de domínio e textos em português do Brasil:** `produto`, `linha`, `categoria`, `grade`, `pedido`, `lojista`.
- **Acessibilidade e estilo nas telas:** cores **só pelos tokens** do Tailwind; **cantos retos**; contraste **WCAG AA**; alvos de **44 px**; todo campo com `<label>`; foco visível.
- **Imports:** em `src/lib`, `scripts`, `functions` e `e2e`, só relativos; `@/` só em `src/app` e `src/componentes`.
- **Testes:** `*.test.ts(x)` ao lado do código; os de componente começam com `// @vitest-environment jsdom`, usam `fireEvent` e `renderizarNoPainel`.
- **Commits:** mensagens em português no formato `tipo: descrição`, terminando com as linhas de atribuição que a **sessão de execução** receber. Não copie as desta sessão de planejamento.

## Review Focus

Para a revisão final da branch, além do que cada tarefa testa. Primeiro as armadilhas do projeto:
- nada do Node em `src/lib/api/`;
- nenhum segredo, token, hash ou preço no diff;
- nenhum arquivo de `content/`, de `scripts/fixtures/`, do `package.json` ou do `package-lock.json` alterado;
- nenhum arquivo do site público alterado (Tarefa 6, passo 4).

As entradas que o spec implica e que mais podem morder quem usa o catálogo. Cada uma tem o seu teste na tarefa dona do código:
1. **O `/versao.json` não responde** (sem rede, ou o site fora do ar) ao abrir o painel. O painel abre do mesmo jeito, e as fotos publicadas vão com o commit do catálogo, nunca no endereço do site público (Tarefa 3: "sem o versao.json…", na central e na foto).
2. **Um token com *Contents* só de leitura** (ou sem leitura). A pessoa da loja vê "O token do GitHub não tem a permissão de que o painel precisa…", e não "a conexão expirou"; o log diz qual permissão o GitHub aceitaria (Tarefa 1).
3. **O servidor recusa o "Sair"** (403 de origem, 500). O aviso mostra o motivo do servidor e não manda conferir a internet; a sessão continua (Tarefa 2).
4. **A Cloudflare serve o PDF sem `Content-Length`.** O `conferir` baixa e mede, em vez de aprovar "1 KB" (Tarefa 4).
5. **Um documento cita uma mensagem que o painel não mostra**, ou a contagem errada de conferências. O teste dos documentos falha (Tarefa 5).

Confira também, à mão:
- **o endereço da foto** no painel aberto (DevTools → Network) tem `?site=` e muda depois do "No ar ✓". Nenhuma tela do painel pede `/img/…webp` sem o parâmetro: hoje todas passam por `useUrlDaFoto`; uma tela nova que montar o endereço sozinha volta a ter o problema;
- **a conferência final de `docs/operacao.md` (2.9)** cita os textos que o painel e o site mostram de verdade. A guarda da Tarefa 5 só cobre a tabela da seção 10.

---

## Estrutura de arquivos desta fase

```
src/lib/api/github.ts                          (alterado) sem-permissao, erros do GraphQL, operação em toda resposta inválida
src/lib/api/github.test.ts                     (alterado)
src/componentes/painel/MoldeDoPainel.tsx       (alterado) "Sair" com o motivo da recusa
src/componentes/painel/MoldeDoPainel.test.tsx  (alterado)
src/lib/painel/central.ts                      (alterado) commitNoAr no Instantaneo, lido ao abrir e na espera
src/componentes/painel/useUrlDaFoto.ts         (alterado) ?site=<commit> nas fotos publicadas
src/componentes/painel/useImagemQuebrada.ts    (alterado) só o comentário
src/lib/painel/central.test.ts, central-publicar.test.ts,
src/componentes/painel/FotoDoPainel.test.tsx, PreVisualizacao.test.tsx   (alterados)
scripts/conferir/conferir.ts                   (alterado) segmentos do Next, PDF sem Content-Length, sem a foto inexistente
scripts/conferir/conferir.test.ts              (alterado)
docs/operacao.md                               (alterado) telas, 12 de 12, conferência final (2.9), logs, token, CPU, problemas
docs/guia-do-painel.md, README.md              (alterados) uma linha cada
scripts/documentos.test.ts                     (alterado) "N de N" e as mensagens da tabela de problemas
```

## Notas para depois da fase 6

Com a 6b integrada e a conferência final feita, o catálogo está no ar e o projeto entra em manutenção. O que fica para depois, sem prazo:

- **Token do GitHub:** vence em um ano. A renovação está em `docs/operacao.md`, seção 4; ponha o lembrete na agenda no dia da primeira publicação.
- **Domínio próprio:** quando houver acesso ao DNS de `realacessoriosloja.com.br`, `docs/operacao.md`, seção 6. Junto vêm a regra de Rate Limiting do WAF (se a zona for para a Cloudflare) e, se quiser, o redirecionamento do `pages.dev`.
- **Cloudflare Web Analytics** (spec §15, opcional e gratuito): visitas sem cookies, ligadas no painel da Cloudflare, sem mudar código.
- **Node 22 tem fim de suporte em abril de 2027.** Antes disso, trocar `.nvmrc` e `NODE_VERSION` para 24 e rodar a suíte, o build e o ponta a ponta.
- **Atualizações do Next.js:** o export no Windows grava os arquivos de segmento em subpastas (no Linux sai certo; `convertSegmentPathToStaticExportFilename` só troca `/` por `.`). A conferência "Navegação entre páginas" do `npm run conferir` mostra o resultado na Cloudflare.
- **O que a conferência final (2.9) achar** vira correção pequena, com teste, numa branch própria. Se nada sair diferente, não há fase 7.
- **Minors:** os campos estreitos da grade ao lado da pré-visualização; o prefixo do caminho no servidor estático antigo; o envio de foto em partes, só testável com `curl`.
- **Fora da v1, de propósito** (spec §3): preços, estoque, várias contas no painel, login de lojistas, pedidos guardados em servidor, outros idiomas e integrações com outras lojas. Pedidos assim pedem um spec novo.

---
### Task 1: As mensagens do GitHub, calibradas pelas respostas documentadas

**Files:**
- Modify: `src/lib/api/github.ts`
- Test: `src/lib/api/github.test.ts`

**Interfaces:**
- Produces: o tipo `'sem-permissao'` em `TipoErroGithub`, traduzido por `erroDeGithub` para `ErroApi(502, 'github-configuracao', 'O token do GitHub não tem a permissão de que o painel precisa no repositório. Avise quem cuida do site: confira as permissões do token (passo 2.3 de docs/operacao.md).')`. A Tarefa 5 cita essa mensagem em `docs/operacao.md` (seção 10), e a guarda dos documentos confere que ela existe no código.
- Não muda: `CodigoErro` (continua `github-configuracao`), `viaGithub`, `linhaDoErro` e as assinaturas de `ClienteGithub`.

O que muda, pelas respostas que o GitHub documenta:
- 403 com `Resource not accessible by personal access token` (ou `… by integration`) é **token sem a permissão** (`sem-permissao`), e não "token vencido". Acontece com *Contents* só de leitura (o painel abre e não publica) ou sem leitura (o painel não abre);
- o erro `FORBIDDEN` do GraphQL (que chega com HTTP 200) também é `sem-permissao`; `NOT_FOUND` e os erros sem tipo continuam `nao-encontrado`;
- no log, o 403 de permissão leva o cabeçalho `X-Accepted-GitHub-Permissions` (`contents=write`), e os erros do GraphQL levam o tipo e a mensagem;
- toda resposta que não serve (`resposta-invalida`: não é JSON, sem SHA, árvore truncada, lista de commits inválida, sem `content/`, JSON grande demais) sai no log **com a operação e o motivo**. Antes, oito lugares criavam o erro sem a operação (o Minor do `github.ts:269` era um deles);
- `sha()` passa a receber de qual chamada veio o valor (`{ status, operacao }`), e `json()` devolve a `operacao` junto com o `status` e os `dados`.

- [ ] **Step 1: Escrever os testes**

````diff
--- a/src/lib/api/github.test.ts
+++ b/src/lib/api/github.test.ts
@@ -225,6 +225,26 @@ describe('erros do GitHub', () => {
     expect(erro.tipo).toBe('limite');
   });
 
+  it.each(['Resource not accessible by personal access token', 'Resource not accessible by integration'])(
+    '403 "%s" é token sem a permissão (Contents só de leitura, por exemplo), e não "token expirado"',
+    async (message) => {
+      const erro = await lerCabeca(falhaComStatus(403, { message })).catch((e) => e);
+      expect(erro.tipo).toBe('sem-permissao');
+      const traduzido = erroDeGithub(erro);
+      expect([traduzido.status, traduzido.codigo]).toEqual([502, 'github-configuracao']);
+      expect(traduzido.message).toBe(
+        'O token do GitHub não tem a permissão de que o painel precisa no repositório. Avise quem cuida do site: confira as permissões do token (passo 2.3 de docs/operacao.md).',
+      );
+    },
+  );
+
+  it('lerEstado: o erro FORBIDDEN do GraphQL é token sem permissão; NOT_FOUND e os sem tipo, repositório não encontrado', async () => {
+    const consulta = (errors: unknown[]) => criarClienteGithub(CONFIG, falhaComStatus(200, { data: { repository: null }, errors })).lerEstado();
+    await expect(consulta([{ type: 'FORBIDDEN', message: 'Resource not accessible by personal access token' }])).rejects.toMatchObject({ tipo: 'sem-permissao' });
+    await expect(consulta([{ type: 'NOT_FOUND', message: "Could not resolve to a Repository with the name 'loja/catalogo'." }])).rejects.toMatchObject({ tipo: 'nao-encontrado' });
+    await expect(consulta([{ message: 'Something went wrong' }])).rejects.toMatchObject({ tipo: 'nao-encontrado' });
+  });
+
   it('falha de rede vira "indisponivel"', async () => {
     const erro = await lerCabeca(() => Promise.reject(new TypeError('fetch failed'))).catch((e) => e);
     expect(erro).toMatchObject({ tipo: 'indisponivel' });
@@ -299,6 +319,43 @@ describe('o log dos erros do GitHub (o que a Cloudflare mostra em tempo real, pa
     expect(await logDe(() => Promise.reject(new RangeError('outro')))).toEqual([]);
   });
 
+  it('o 403 de permissão leva as permissões que o GitHub aceitaria (X-Accepted-GitHub-Permissions)', async () => {
+    const cliente = criarClienteGithub(
+      CONFIG,
+      falhaComStatus(403, { message: 'Resource not accessible by personal access token' }, { 'x-accepted-github-permissions': 'contents=write' }),
+    );
+    expect(await logDe(() => cliente.criarCommit('x', 'a'.repeat(40), 'b'.repeat(40)))).toEqual([
+      'Erro do GitHub em POST git/commits: HTTP 403 (sem-permissao) — Resource not accessible by personal access token (permissões aceitas: contents=write)',
+    ]);
+  });
+
+  it('os erros do GraphQL vão para o log com o tipo e a mensagem de cada um', async () => {
+    const cliente = criarClienteGithub(
+      CONFIG,
+      falhaComStatus(200, { data: { repository: null }, errors: [{ type: 'NOT_FOUND', message: "Could not resolve to a Repository with the name 'loja/catalogo'." }] }),
+    );
+    expect(await logDe(() => cliente.lerEstado())).toEqual([
+      "Erro do GitHub em POST graphql: HTTP 200 (nao-encontrado) — NOT_FOUND: Could not resolve to a Repository with the name 'loja/catalogo'.",
+    ]);
+  });
+
+  it.each<[string, FetchApi, (c: ReturnType<typeof criarClienteGithub>) => Promise<unknown>, string]>([
+    ['resposta que não é JSON', async () => new Response('<html>erro</html>', { status: 200 }), (c) => c.lerCabeca(), 'Erro do GitHub em GET git/ref/heads/main: HTTP 200 (resposta-invalida) — Resposta que não é JSON'],
+    ['SHA que não é SHA', falhaComStatus(200, { object: { sha: 'abc' } }), (c) => c.lerCabeca(), 'Erro do GitHub em GET git/ref/heads/main: HTTP 200 (resposta-invalida) — SHA ausente na resposta'],
+    ['blob sem SHA', falhaComStatus(201, { url: 'x' }), (c) => c.criarBlob(new Response('{}').body!), 'Erro do GitHub em POST git/blobs: HTTP 201 (resposta-invalida) — SHA ausente na resposta'],
+    ['blob que não é JSON', async () => new Response('ok', { status: 201 }), (c) => c.criarBlob(new Response('{}').body!), 'Erro do GitHub em POST git/blobs: HTTP 201 (resposta-invalida) — Resposta que não é JSON'],
+    ['árvore truncada', falhaComStatus(200, { tree: [], truncated: true }), (c) => c.lerArquivos('a'.repeat(40)), `Erro do GitHub em GET git/trees/${'a'.repeat(40)}: HTTP 200 (resposta-invalida) — Árvore incompleta`],
+    ['histórico que não é lista', falhaComStatus(200, { message: 'x' }), (c) => c.historicoDoConteudo(20), 'Erro do GitHub em GET commits: HTTP 200 (resposta-invalida) — Lista de commits inválida'],
+    [
+      'a pasta content/ que falta na branch',
+      falhaComStatus(200, { data: { repository: { ref: { target: { oid: 'a'.repeat(40), tree: { oid: 'b'.repeat(40) } } }, conteudo: null, produtos: null } } }),
+      (c) => c.lerEstado(),
+      'Erro do GitHub em POST graphql: HTTP 200 (resposta-invalida) — A pasta content/ não existe na branch',
+    ],
+  ])('%s: a linha diz a operação e o motivo', async (_caso, buscar, chamar, linha) => {
+    expect(await logDe(() => chamar(criarClienteGithub(CONFIG, buscar)))).toEqual([linha]);
+  });
+
   it('a mensagem do GitHub vai numa linha só, cortada em 300 caracteres', () => {
     const linha = linhaDoErro(new ErroGithub('entrada-invalida', 422, 'x', `primeira\nsegunda ${'y'.repeat(400)}`, 'POST git/trees'));
     expect(linha).toMatch(/^Erro do GitHub em POST git\/trees: HTTP 422 \(entrada-invalida\) — primeira segunda y+$/);
````

- [ ] **Step 2: Rodar e ver falhar**

Run: `npx vitest run src/lib/api/github.test.ts`
Expected: FAIL, `Tests  12 failed | 45 passed (57)`. Os 3 primeiros com `expected 'autenticacao' to be 'sem-permissao'` e `expected ErroGithub: Repositório ou branch não enc… to match object { tipo: 'sem-permissao' }`; os 9 do log com `expected [ Array(1) ] to deeply equal [ Array(1) ]` (a linha sai sem a operação, sem o motivo ou sem as permissões aceitas).

- [ ] **Step 3: Implementar**

````diff
--- a/src/lib/api/github.ts
+++ b/src/lib/api/github.ts
@@ -22,7 +22,15 @@ export function configGithub(env: Ambiente): ConfigGithub {
   return { token: env.GITHUB_TOKEN!, dono: repo[1], nome: repo[2], ramo, urlApi };
 }
 
-export type TipoErroGithub = 'autenticacao' | 'limite' | 'nao-encontrado' | 'branch-protegida' | 'indisponivel' | 'entrada-invalida' | 'resposta-invalida';
+export type TipoErroGithub =
+  | 'autenticacao'
+  | 'sem-permissao'
+  | 'limite'
+  | 'nao-encontrado'
+  | 'branch-protegida'
+  | 'indisponivel'
+  | 'entrada-invalida'
+  | 'resposta-invalida';
 
 export class ErroGithub extends Error {
   constructor(
@@ -44,6 +52,12 @@ export function erroDeGithub(erro: ErroGithub): ErroApi {
   switch (erro.tipo) {
     case 'autenticacao':
       return new ErroApi(502, 'github-token', 'A conexão com o GitHub expirou. Avise quem cuida do site: o token do GitHub precisa ser renovado (passo a passo em docs/operacao.md).');
+    case 'sem-permissao':
+      return new ErroApi(
+        502,
+        'github-configuracao',
+        'O token do GitHub não tem a permissão de que o painel precisa no repositório. Avise quem cuida do site: confira as permissões do token (passo 2.3 de docs/operacao.md).',
+      );
     case 'limite':
       return new ErroApi(503, 'github-limite', 'O GitHub pediu uma pausa. Tente de novo em alguns minutos.');
     case 'nao-encontrado':
@@ -141,12 +155,22 @@ type RespostaEstado = {
       produtos: { entries: EntradaGraphql[] } | null;
     } | null;
   };
-  errors?: { message: string }[];
+  errors?: { type?: string; message?: string }[];
 };
 
+/** Uma resposta do GitHub que não tem o que o painel precisa: o motivo vai para o log junto com a chamada. */
+const respostaInvalida = (status: number, motivo: string, operacao: string) => new ErroGithub('resposta-invalida', status, motivo, motivo, operacao);
+
+/**
+ * Os textos que o GitHub documenta para cada caso (calibrados na fase 6b): 401 "Bad credentials" é token vencido ou apagado;
+ * 403 "Resource not accessible by personal access token" é token sem a permissão (por exemplo, *Contents* só de leitura).
+ */
 function classificar(status: number, mensagem: string, cabecalhos: Headers, operacao: string): ErroGithub {
   const texto = `GitHub respondeu ${status}`;
-  const erro = (tipo: TipoErroGithub) => new ErroGithub(tipo, status, texto, mensagem, operacao);
+  // Num 403 de permissão, o GitHub diz quais permissões resolveriam (`contents=write`): vale ver isso no log.
+  const aceitas = cabecalhos.get('x-accepted-github-permissions');
+  const detalhe = aceitas ? `${mensagem} (permissões aceitas: ${aceitas})` : mensagem;
+  const erro = (tipo: TipoErroGithub) => new ErroGithub(tipo, status, texto, detalhe, operacao);
   if (status === 401) return erro('autenticacao');
   if (status === 429) return erro('limite');
   if ((status === 403 || status === 422) && /protected branch|protected ref|required status check|branch protection|repository rule|through a pull request|approving review/i.test(mensagem)) {
@@ -154,7 +178,8 @@ function classificar(status: number, mensagem: string, cabecalhos: Headers, oper
   }
   if (status === 403) {
     const esgotado = cabecalhos.get('x-ratelimit-remaining') === '0' || cabecalhos.has('retry-after') || /rate limit|abuse/i.test(mensagem);
-    return erro(esgotado ? 'limite' : 'autenticacao');
+    if (esgotado) return erro('limite');
+    return erro(/not accessible by/i.test(mensagem) ? 'sem-permissao' : 'autenticacao');
   }
   if (status === 404) return erro('nao-encontrado');
   if (status === 422) return erro('entrada-invalida');
@@ -188,7 +213,11 @@ export function criarClienteGithub(config: ConfigGithub, buscar: FetchApi): Clie
     return { resposta, texto };
   }
 
-  async function json<T>(metodo: string, url: string, corpo?: unknown, aceitar: number[] = []): Promise<{ status: number; dados: T }> {
+  /** O JSON de uma chamada, com o status e a operação (para o log, se o que veio não servir). */
+  type Lido<T> = { status: number; dados: T; operacao: string };
+
+  async function json<T>(metodo: string, url: string, corpo?: unknown, aceitar: number[] = []): Promise<Lido<T>> {
+    const operacao = operacaoDe(metodo, url);
     const { resposta, texto } = await pedir(metodo, url, corpo === undefined ? undefined : JSON.stringify(corpo), corpo === undefined ? {} : { 'content-type': 'application/json' });
     if (!resposta.ok && !aceitar.includes(resposta.status)) {
       let mensagem = '';
@@ -197,29 +226,30 @@ export function criarClienteGithub(config: ConfigGithub, buscar: FetchApi): Clie
       } catch {
         mensagem = '';
       }
-      throw classificar(resposta.status, semToken(mensagem), resposta.headers, operacaoDe(metodo, url));
+      throw classificar(resposta.status, semToken(mensagem), resposta.headers, operacao);
     }
     try {
-      return { status: resposta.status, dados: JSON.parse(texto) as T };
+      return { status: resposta.status, dados: JSON.parse(texto) as T, operacao };
     } catch {
-      throw new ErroGithub('resposta-invalida', resposta.status, 'Resposta que não é JSON');
+      throw respostaInvalida(resposta.status, 'Resposta que não é JSON', operacao);
     }
   }
 
-  const sha = (valor: unknown): string => {
-    if (typeof valor !== 'string' || !/^[0-9a-f]{40}$/.test(valor)) throw new ErroGithub('resposta-invalida', 200, 'SHA ausente na resposta');
+  /** O SHA que veio numa resposta; `lido` diz de qual chamada, para o log. */
+  const sha = (valor: unknown, lido: { status: number; operacao: string }): string => {
+    if (typeof valor !== 'string' || !/^[0-9a-f]{40}$/.test(valor)) throw respostaInvalida(lido.status, 'SHA ausente na resposta', lido.operacao);
     return valor;
   };
 
   async function lerCommit(commit: string): Promise<CommitLido> {
-    const { dados } = await json<{ tree?: { sha?: string }; message?: string; author?: { date?: string } }>('GET', `${repo}/git/commits/${commit}`);
-    return { sha: commit, arvore: sha(dados.tree?.sha), mensagem: dados.message ?? '', data: dados.author?.date ?? '' };
+    const lido = await json<{ tree?: { sha?: string }; message?: string; author?: { date?: string } }>('GET', `${repo}/git/commits/${commit}`);
+    return { sha: commit, arvore: sha(lido.dados.tree?.sha, lido), mensagem: lido.dados.message ?? '', data: lido.dados.author?.date ?? '' };
   }
 
   return {
     async lerCabeca() {
       const ref = await json<{ object?: { sha?: string } }>('GET', `${repo}/git/ref/heads/${config.ramo}`);
-      const commit = sha(ref.dados.object?.sha);
+      const commit = sha(ref.dados.object?.sha, ref);
       return { commit, arvore: (await lerCommit(commit)).arvore };
     },
 
@@ -231,53 +261,63 @@ export function criarClienteGithub(config: ConfigGithub, buscar: FetchApi): Clie
         conteudo: `refs/heads/${config.ramo}:content`,
         produtos: `refs/heads/${config.ramo}:content/produtos`,
       };
-      const { dados } = await json<RespostaEstado>('POST', `${config.urlApi}/graphql`, { query: CONSULTA_ESTADO, variables: variaveis });
+      const lido = await json<RespostaEstado>('POST', `${config.urlApi}/graphql`, { query: CONSULTA_ESTADO, variables: variaveis });
+      const { dados } = lido;
       const repositorio = dados.data?.repository;
-      if (dados.errors?.length || !repositorio?.ref) throw new ErroGithub('nao-encontrado', 200, 'Repositório ou branch não encontrados');
-      if (!repositorio.conteudo) throw new ErroGithub('resposta-invalida', 200, 'A pasta content/ não existe na branch');
+      if (dados.errors?.length || !repositorio?.ref) {
+        // O GraphQL responde 200 com a lista de erros: `FORBIDDEN` é o token sem acesso; `NOT_FOUND`, o repositório ou a branch.
+        const erros = dados.errors ?? [];
+        const detalhe = semToken(erros.map((e) => [e.type, e.message].filter(Boolean).join(': ')).join('; '));
+        const tipo = erros.some((e) => e.type === 'FORBIDDEN') ? 'sem-permissao' : 'nao-encontrado';
+        throw new ErroGithub(tipo, lido.status, 'Repositório ou branch não encontrados', detalhe, lido.operacao);
+      }
+      if (!repositorio.conteudo) throw respostaInvalida(lido.status, 'A pasta content/ não existe na branch', lido.operacao);
       const textos: Record<string, string> = {};
       const juntar = (entradas: EntradaGraphql[] | undefined, pasta: string) => {
         for (const entrada of entradas ?? []) {
           if (entrada.type !== 'blob' || !entrada.name.endsWith('.json')) continue;
           if (entrada.object?.isTruncated || typeof entrada.object?.text !== 'string') {
-            throw new ErroGithub('resposta-invalida', 200, `Arquivo grande demais ou binário: ${pasta}${entrada.name}`);
+            throw respostaInvalida(lido.status, `Arquivo grande demais ou binário: ${pasta}${entrada.name}`, lido.operacao);
           }
           textos[`${pasta}${entrada.name}`] = entrada.object.text;
         }
       };
       juntar(repositorio.conteudo.entries, 'content/');
       juntar(repositorio.produtos?.entries, 'content/produtos/');
-      return { commit: sha(repositorio.ref.target.oid), arvore: sha(repositorio.ref.target.tree?.oid), textos };
+      return { commit: sha(repositorio.ref.target.oid, lido), arvore: sha(repositorio.ref.target.tree?.oid, lido), textos };
     },
 
     async lerArquivos(arvore) {
-      const { dados } = await json<{ tree?: { path: string; type: string; sha: string }[]; truncated?: boolean }>('GET', `${repo}/git/trees/${arvore}?recursive=1`);
-      if (dados.truncated || !Array.isArray(dados.tree)) throw new ErroGithub('resposta-invalida', 200, 'Árvore incompleta');
+      const lido = await json<{ tree?: { path: string; type: string; sha: string }[]; truncated?: boolean }>('GET', `${repo}/git/trees/${arvore}?recursive=1`);
+      if (lido.dados.truncated || !Array.isArray(lido.dados.tree)) throw respostaInvalida(lido.status, 'Árvore incompleta', lido.operacao);
       const arquivos: Record<string, string> = {};
-      for (const item of dados.tree) {
-        if (item.type === 'blob' && item.path.startsWith('content/')) arquivos[item.path] = sha(item.sha);
+      for (const item of lido.dados.tree) {
+        if (item.type === 'blob' && item.path.startsWith('content/')) arquivos[item.path] = sha(item.sha, lido);
       }
       return arquivos;
     },
 
     async criarBlob(corpo) {
+      const operacao = operacaoDe('POST', `${repo}/git/blobs`);
       const { resposta, texto } = await pedir('POST', `${repo}/git/blobs`, corpo as unknown as BodyInit, { 'content-type': 'application/json' });
-      if (!resposta.ok) throw classificar(resposta.status, semToken(texto), resposta.headers, operacaoDe('POST', `${repo}/git/blobs`));
+      if (!resposta.ok) throw classificar(resposta.status, semToken(texto), resposta.headers, operacao);
+      let dados: { sha?: string };
       try {
-        return sha((JSON.parse(texto) as { sha?: string }).sha);
-      } catch (e) {
-        throw e instanceof ErroGithub ? e : new ErroGithub('resposta-invalida', resposta.status, 'Resposta que não é JSON');
+        dados = JSON.parse(texto) as { sha?: string };
+      } catch {
+        throw respostaInvalida(resposta.status, 'Resposta que não é JSON', operacao);
       }
+      return sha(dados.sha, { status: resposta.status, operacao });
     },
 
     async criarArvore(base, entradas) {
-      const { dados } = await json<{ sha?: string }>('POST', `${repo}/git/trees`, { base_tree: base, tree: entradas });
-      return sha(dados.sha);
+      const lido = await json<{ sha?: string }>('POST', `${repo}/git/trees`, { base_tree: base, tree: entradas });
+      return sha(lido.dados.sha, lido);
     },
 
     async criarCommit(mensagem, arvore, pai) {
-      const { dados } = await json<{ sha?: string }>('POST', `${repo}/git/commits`, { message: mensagem, tree: arvore, parents: [pai] });
-      return sha(dados.sha);
+      const lido = await json<{ sha?: string }>('POST', `${repo}/git/commits`, { message: mensagem, tree: arvore, parents: [pai] });
+      return sha(lido.dados.sha, lido);
     },
 
     async atualizarRamo(commit) {
@@ -299,18 +339,18 @@ export function criarClienteGithub(config: ConfigGithub, buscar: FetchApi): Clie
     lerCommit,
 
     async subarvoreDoConteudo(arvoreRaiz) {
-      const { dados } = await json<{ tree?: { path: string; type: string; sha: string }[] }>('GET', `${repo}/git/trees/${arvoreRaiz}`);
-      const entrada = dados.tree?.find((e) => e.path === 'content' && e.type === 'tree');
-      return entrada ? sha(entrada.sha) : null;
+      const lido = await json<{ tree?: { path: string; type: string; sha: string }[] }>('GET', `${repo}/git/trees/${arvoreRaiz}`);
+      const entrada = lido.dados.tree?.find((e) => e.path === 'content' && e.type === 'tree');
+      return entrada ? sha(entrada.sha, lido) : null;
     },
 
     async historicoDoConteudo(limite) {
-      const { dados } = await json<{ sha: string; commit: { message: string; author?: { date?: string } } }[]>(
+      const lido = await json<{ sha: string; commit: { message: string; author?: { date?: string } } }[]>(
         'GET',
         `${repo}/commits?sha=${encodeURIComponent(config.ramo)}&path=content&per_page=${limite}`,
       );
-      if (!Array.isArray(dados)) throw new ErroGithub('resposta-invalida', 200, 'Lista de commits inválida');
-      return dados.map((c) => ({ sha: sha(c.sha), mensagem: c.commit.message, data: c.commit.author?.date ?? '' }));
+      if (!Array.isArray(lido.dados)) throw respostaInvalida(lido.status, 'Lista de commits inválida', lido.operacao);
+      return lido.dados.map((c) => ({ sha: sha(c.sha, lido), mensagem: c.commit.message, data: c.commit.author?.date ?? '' }));
     },
   };
 }
````

- [ ] **Step 4: Rodar e ver passar**

Run: `npx vitest run src/lib/api/github.test.ts`
Expected: PASS, `Tests  57 passed (57)`.

- [ ] **Step 5: Tipos e suíte**

Run: `npm run typecheck` e depois `npx vitest run`
Expected: `tsc --noEmit` sem erros; `Test Files  142 passed (142)` e `Tests  1250 passed (1250)`.

- [ ] **Step 6: Commit**

```bash
git add src/lib/api/github.ts src/lib/api/github.test.ts
git commit -m "fix: token do GitHub sem permissão tem mensagem própria, e o log diz a operação e o motivo de toda resposta do GitHub que não serve"
```

### Task 2: "Sair" diz por que não saiu

**Files:**
- Modify: `src/componentes/painel/MoldeDoPainel.tsx`
- Test: `src/componentes/painel/MoldeDoPainel.test.tsx`

**Interfaces:**
- Consumes: `ErroDaApi` de `@/lib/painel/api` (`status` 0 é sem resposta; `message` já vem em português).
- Produces: nada para outras tarefas.

Hoje qualquer falha do logout diz "confira a internet". Sem resposta (status 0), continua assim; com o servidor recusando (403 de origem, 500…), o aviso traz a mensagem do servidor. Nos dois casos, "Enquanto isso, a sessão continua aberta neste navegador." e o painel não vai para a entrada.

- [ ] **Step 1: Escrever o teste**

````diff
--- a/src/componentes/painel/MoldeDoPainel.test.tsx
+++ b/src/componentes/painel/MoldeDoPainel.test.tsx
@@ -160,6 +160,21 @@ describe('MoldeDoPainel', () => {
     }
   });
 
+  it('"Sair" recusado pelo servidor mostra o que o servidor disse, e não manda conferir a internet', async () => {
+    const recusa = { erro: 'origem-invalida', mensagem: 'Requisição de outra origem.' };
+    vi.stubGlobal('fetch', async () => new Response(JSON.stringify(recusa), { status: 403, headers: { 'content-type': 'application/json' } }));
+    try {
+      await renderizarNoPainel(tela);
+      fireEvent.click(screen.getByRole('button', { name: 'Sair' }));
+      const alerta = await screen.findByRole('alert');
+      expect(alerta).toHaveTextContent('Não foi possível sair: Requisição de outra origem. Enquanto isso, a sessão continua aberta neste navegador.');
+      expect(alerta).not.toHaveTextContent('internet');
+      expect(substituir).not.toHaveBeenCalled();
+    } finally {
+      vi.unstubAllGlobals();
+    }
+  });
+
   it('tem o atalho para pular para o conteúdo', async () => {
     await renderizarNoPainel(tela);
     expect(screen.getByRole('link', { name: 'Pular para o conteúdo' })).toHaveAttribute('href', '#conteudo-do-painel');
````

- [ ] **Step 2: Rodar e ver falhar**

Run: `npx vitest run src/componentes/painel/MoldeDoPainel.test.tsx`
Expected: FAIL, `Tests  1 failed | 14 passed (15)`: `Expected element to have text content: Não foi possível sair: Requisição de outra origem. …` e recebido "Não foi possível sair: confira a internet e tente de novo. …".

- [ ] **Step 3: Implementar**

````diff
--- a/src/componentes/painel/MoldeDoPainel.tsx
+++ b/src/componentes/painel/MoldeDoPainel.tsx
@@ -4,7 +4,7 @@ import Link from 'next/link';
 import { usePathname, useRouter, useSearchParams } from 'next/navigation';
 import { Suspense, useEffect, useState, type ReactNode } from 'react';
 import { Logo } from '@/componentes/marca/Logo';
-import { criarClienteApi } from '@/lib/painel/api';
+import { criarClienteApi, ErroDaApi } from '@/lib/painel/api';
 import { enderecoDeEntrada, ROTA_DE_ENTRADA, TELAS, telaDoCaminho } from '@/lib/painel/navegacao';
 import { plural } from '@/lib/texto/plural';
 import { AvisosDoRascunho } from './AvisosDoRascunho';
@@ -73,19 +73,22 @@ function Estrutura({ children }: { children: ReactNode }) {
   const parametros = useSearchParams().toString();
   const atual = parametros ? `${caminho}?${parametros}` : caminho;
   const tela = telaDoCaminho(caminho);
-  const [falhaAoSair, setFalhaAoSair] = useState(false);
+  /** Por que o "Sair" não saiu (`null` enquanto não falhou). */
+  const [falhaAoSair, setFalhaAoSair] = useState<string | null>(null);
 
   useEffect(() => {
     if (painel.fase === 'sem-sessao') router.replace(enderecoDeEntrada(atual));
   }, [painel.fase, atual, router]);
 
   async function sair() {
-    setFalhaAoSair(false);
+    setFalhaAoSair(null);
     try {
       await criarClienteApi().logout();
-    } catch {
-      // Sem resposta, o cookie da sessão continua no navegador: a pessoa precisa saber que não saiu.
-      setFalhaAoSair(true);
+    } catch (e) {
+      // Sem resposta, ou com o servidor recusando, o cookie da sessão continua no navegador: a pessoa precisa saber que não saiu.
+      // Só a falta de resposta é caso de conferir a internet; uma recusa traz a mensagem do servidor.
+      const recusa = e instanceof ErroDaApi && e.status !== 0 ? e.message : null;
+      setFalhaAoSair(recusa ?? 'confira a internet e tente de novo.');
       return;
     }
     router.replace(ROTA_DE_ENTRADA);
@@ -147,7 +150,7 @@ function Estrutura({ children }: { children: ReactNode }) {
         <main id="conteudo-do-painel" className="min-w-0 flex-1 px-4 pb-24 pt-4 sm:px-6 md:px-0 md:pb-10 md:pt-6">
           {falhaAoSair && (
             <p role="alert" className={`${ERRO} mb-3`}>
-              Não foi possível sair: confira a internet e tente de novo. Enquanto isso, a sessão continua aberta neste navegador.
+              Não foi possível sair: {falhaAoSair} Enquanto isso, a sessão continua aberta neste navegador.
             </p>
           )}
           {painel.fase === 'pronto' || painel.fase === 'conteudo-invalido' ? <AvisosDoRascunho /> : null}
````

- [ ] **Step 4: Rodar e ver passar**

Run: `npx vitest run src/componentes/painel/MoldeDoPainel.test.tsx`
Expected: PASS, `Tests  15 passed (15)`.

- [ ] **Step 5: Tipos e suíte**

Run: `npm run typecheck` e depois `npx vitest run`
Expected: `tsc --noEmit` sem erros; `Test Files  142 passed (142)` e `Tests  1251 passed (1251)`.

- [ ] **Step 6: Commit**

```bash
git add src/componentes/painel/MoldeDoPainel.tsx src/componentes/painel/MoldeDoPainel.test.tsx
git commit -m "fix: \"Sair\" recusado pelo servidor mostra o motivo, e só a falta de resposta manda conferir a internet"
```

### Task 3: A foto recém-publicada sai do "Processando" sozinha (`?site=<commit no ar>`)

**Files:**
- Modify: `src/lib/painel/central.ts` (`Instantaneo.commitNoAr`, `anotarCommitNoAr`, `iniciar`, `estaNoAr`)
- Modify: `src/componentes/painel/useUrlDaFoto.ts`
- Modify: `src/componentes/painel/useImagemQuebrada.ts` (só o comentário)
- Test: `src/lib/painel/central.test.ts`, `src/lib/painel/central-publicar.test.ts`, `src/componentes/painel/FotoDoPainel.test.tsx`, `src/componentes/painel/PreVisualizacao.test.tsx`

**Interfaces:**
- Consumes: `ClienteApi.versao(): Promise<{ commit: string | null; geradoEm: string }>` (já existe; lê `/versao.json?t=…` sem cache).
- Produces: `Instantaneo.commitNoAr: string | null` (e `INSTANTANEO_INICIAL.commitNoAr = null`). O endereço de uma foto publicada no painel passa a ser `/img/<base>-<largura>.webp?site=<12 primeiros caracteres de commitNoAr, ou de base.sha>`. Todas as telas do painel já passam por `useUrlDaFoto` (`FotoDoPainel`, `PreVisualizacao`, `EditorDePontos`); o site público não muda.

Por quê (Decisão 3): logo depois de publicar, a foto nova ainda não existe em `/img/` e o site responde 404. Hoje:
- o `<img>` fica "Processando" até o endereço mudar, e o endereço não muda quando o build termina (o Minor da 6a);
- se a Cloudflare guardar aquele 404 por um ano (o `_headers` dá `immutable` a `/img/*`), a foto ficaria quebrada naquele navegador, no painel e no site público.

Com o commit do site no endereço:
- o 404 fica num endereço só do painel;
- quando a espera vê o commit novo no `/versao.json` ("No ar ✓"), o endereço muda e a foto é pedida de novo;
- ao abrir o painel, a central lê o `/versao.json` junto com o estado. Se ele falhar, o painel abre do mesmo jeito e as fotos usam o commit do catálogo (`base.sha`).

O ajudante `previa` do teste da pré-visualização passa a desenhar a tela **dentro da central** (como no painel), senão ela não vê o commit.

- [ ] **Step 1: Escrever os testes**

`src/lib/painel/central.test.ts`:

````diff
--- a/src/lib/painel/central.test.ts
+++ b/src/lib/painel/central.test.ts
@@ -39,6 +39,22 @@ describe('central do painel', () => {
       expect(e.conflitos).toEqual([]);
     });
 
+    it('abre sabendo qual commit o site mostra (o versao.json): é ele que vai no endereço das fotos publicadas', async () => {
+      const { central, s } = await montar();
+      s.versaoNoAr.commit = 'c'.repeat(40);
+      await central.iniciar();
+      expect(central.obter().commitNoAr).toBe('c'.repeat(40));
+    });
+
+    it('sem o versao.json (sem rede, ou o site fora do ar), o painel abre do mesmo jeito', async () => {
+      const s = await criarServidorDeTeste();
+      await s.entrar();
+      const api = { ...s.api, versao: () => Promise.reject(new ErroDaApi(0, 'rede', 'Sem conexão com o servidor. Confira a internet e tente de novo.')) };
+      const central = criarCentral({ api, armazem: criarArmazemEmMemoria(), atrasoDaGravacaoMs: 0 });
+      await central.iniciar();
+      expect(central.obter()).toMatchObject({ fase: 'pronto', commitNoAr: null });
+    });
+
     it('erro de rede: mensagem em português, vale tentar de novo, e tentar de novo funciona', async () => {
       const s = await criarServidorDeTeste();
       await s.entrar();
````

`src/lib/painel/central-publicar.test.ts`:

````diff
--- a/src/lib/painel/central-publicar.test.ts
+++ b/src/lib/painel/central-publicar.test.ts
@@ -258,6 +258,19 @@ describe('publicar', () => {
   });
 
   describe('esperar o site', () => {
+    it('o commit que o site mostra acompanha a espera: muda quando o build novo entra no ar (as fotos publicadas tentam de novo)', async () => {
+      const { s, central } = await montar();
+      const antes = s.github.cabeca();
+      expect(central.obter().commitNoAr).toBe(antes);
+      editarColeira(central, 'Coleira Dupla');
+      await central.publicar();
+      // O commit entrou, mas o site ainda é o de antes.
+      expect(central.obter().commitNoAr).toBe(antes);
+      await aguardarFase(central, 'no-ar');
+      expect(central.obter().commitNoAr).toBe(s.github.cabeca());
+      expect(central.obter().commitNoAr).not.toBe(antes);
+    });
+
     it('consulta o versao.json de 10 em 10 segundos até o commit aparecer', async () => {
       const { central, esperas } = await montar({ entrarNoSite: (n) => n >= 3 });
       editarColeira(central, 'Coleira Dupla');
````

`src/componentes/painel/FotoDoPainel.test.tsx`:

````diff
--- a/src/componentes/painel/FotoDoPainel.test.tsx
+++ b/src/componentes/painel/FotoDoPainel.test.tsx
@@ -1,16 +1,27 @@
 // @vitest-environment jsdom
 import { act, fireEvent, screen } from '@testing-library/react';
 import { afterEach, describe, expect, it, vi } from 'vitest';
+import { ErroDaApi } from '@/lib/painel/api';
 import { definirProduto, guardarFoto } from '@/lib/painel/rascunho';
+import { criarServidorDeTeste } from '@/lib/painel/teste-painel';
 import { FotoDoPainel } from './FotoDoPainel';
 import { renderizarNoPainel } from './teste-central';
 
 afterEach(() => vi.restoreAllMocks());
 
 describe('FotoDoPainel', () => {
-  it('foto publicada vem de /img/, em 400 px', async () => {
-    await renderizarNoPainel(<FotoDoPainel arquivo="coleira-teste-0a1b2c3d.jpg" alt="Coleira" />);
-    expect(screen.getByRole('img', { name: 'Coleira' })).toHaveAttribute('src', '/img/coleira-teste-0a1b2c3d-400.webp');
+  it('foto publicada vem de /img/, em 400 px, com o commit que o site mostra (nunca o endereço que o site público usa)', async () => {
+    const servidor = await criarServidorDeTeste();
+    servidor.versaoNoAr.commit = 'c'.repeat(40);
+    await renderizarNoPainel(<FotoDoPainel arquivo="coleira-teste-0a1b2c3d.jpg" alt="Coleira" />, { servidor });
+    expect(screen.getByRole('img', { name: 'Coleira' })).toHaveAttribute('src', '/img/coleira-teste-0a1b2c3d-400.webp?site=cccccccccccc');
+  });
+
+  it('sem o versao.json, a foto publicada vai com o commit do catálogo (continua fora do endereço do site público)', async () => {
+    const servidor = await criarServidorDeTeste();
+    const api = { ...servidor.api, versao: () => Promise.reject(new ErroDaApi(0, 'rede', 'Sem conexão com o servidor. Confira a internet e tente de novo.')) };
+    await renderizarNoPainel(<FotoDoPainel arquivo="coleira-teste-0a1b2c3d.jpg" alt="Coleira" />, { servidor, api });
+    expect(screen.getByRole('img', { name: 'Coleira' })).toHaveAttribute('src', `/img/coleira-teste-0a1b2c3d-400.webp?site=${servidor.github.cabeca().slice(0, 12)}`);
   });
 
   it('foto publicada cujo build ainda não terminou (sem arquivo em /img/) aparece como "processando"', async () => {
@@ -21,13 +32,27 @@ describe('FotoDoPainel', () => {
     expect(aviso).toHaveAttribute('data-estado', 'processando');
   });
 
+  it('"Processando" some sozinho quando a publicação entra no ar: o endereço muda com o commit do site e a foto é pedida de novo', async () => {
+    const { central, servidor } = await renderizarNoPainel(<FotoDoPainel arquivo="coleira-teste-0a1b2c3d.jpg" alt="Coleira" />);
+    fireEvent.error(screen.getByRole('img', { name: 'Coleira' }));
+    expect(screen.getByRole('img', { name: 'Coleira (processando)' })).toBeInTheDocument();
+    const coleira = central.obter().base!.conteudo.produtos.find((p) => p.id === 'coleira-teste')!;
+    act(() => central.editar((r, base) => definirProduto(r, base, { ...coleira, nome: 'Coleira Nova' })));
+    await act(async () => void (await central.publicar()));
+    // O build terminou: o site passa a mostrar o commit da publicação.
+    servidor.versaoNoAr.commit = servidor.github.cabeca();
+    const foto = await screen.findByRole('img', { name: 'Coleira' });
+    expect(foto).toHaveAttribute('src', `/img/coleira-teste-0a1b2c3d-400.webp?site=${servidor.github.cabeca().slice(0, 12)}`);
+    expect(screen.queryByRole('img', { name: 'Coleira (processando)' })).toBeNull();
+  });
+
   it('foto nova, só no rascunho, vem dos bytes guardados; e o endereço é liberado ao sair', async () => {
     const criar = vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:foto-nova');
     const liberar = vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => {});
     const bytes = new Blob(['x']);
-    const { central, resultado } = await renderizarNoPainel(<FotoDoPainel arquivo="coleira-teste-99999999.jpg" alt="Nova" />);
+    const { central, servidor, resultado } = await renderizarNoPainel(<FotoDoPainel arquivo="coleira-teste-99999999.jpg" alt="Nova" />);
     // Enquanto os bytes não estão no rascunho, a foto é tratada como publicada (e, sem arquivo em /img/, vira "processando").
-    expect(screen.getByRole('img', { name: 'Nova' })).toHaveAttribute('src', '/img/coleira-teste-99999999-400.webp');
+    expect(screen.getByRole('img', { name: 'Nova' })).toHaveAttribute('src', `/img/coleira-teste-99999999-400.webp?site=${servidor.github.cabeca().slice(0, 12)}`);
     const coleira = central.obter().base!.conteudo.produtos.find((p) => p.id === 'coleira-teste')!;
     act(() =>
       central.editar((r, base) => definirProduto(guardarFoto(r, 'coleira-teste-99999999.jpg', bytes), base, { ...coleira, fotos: [...coleira.fotos, { arquivo: 'coleira-teste-99999999.jpg', alt: 'Nova', pontos: [] }] })),
````

`src/componentes/painel/PreVisualizacao.test.tsx`:

````diff
--- a/src/componentes/painel/PreVisualizacao.test.tsx
+++ b/src/componentes/painel/PreVisualizacao.test.tsx
@@ -3,6 +3,7 @@ import { fireEvent, screen, within } from '@testing-library/react';
 import { beforeEach, describe, expect, it, vi } from 'vitest';
 import { EditorDeProduto } from './EditorDeProduto';
 import { PreVisualizacao } from './PreVisualizacao';
+import { ContextoDaCentral } from './ProvedorDoPainel';
 import { renderizarNoPainel } from './teste-central';
 import { gradeTamanhoCor, produtoExemplo } from '@/lib/conteudo/exemplo';
 import type { Produto } from '@/lib/conteudo/esquemas';
@@ -17,17 +18,22 @@ beforeEach(() => {
 async function previa(produto: Produto) {
   const painel = await renderizarNoPainel(<div />);
   const conteudo = painel.central.obter().conteudo!;
-  painel.resultado.rerender(<PreVisualizacao produto={produto} conteudo={conteudo} />);
+  // Dentro da central, como no painel: o endereço das fotos publicadas depende do commit que o site mostra.
+  painel.resultado.rerender(
+    <ContextoDaCentral.Provider value={painel.central}>
+      <PreVisualizacao produto={produto} conteudo={conteudo} />
+    </ContextoDaCentral.Provider>,
+  );
   return painel;
 }
 
 describe('PreVisualizacao — o cartão (spec §8.3)', () => {
   it('mostra o que o cartão do site mostra: referências, categoria, foto, nome, resumo da grade e o botão', async () => {
-    await previa(produtoExemplo({ ref: null, grade: gradeTamanhoCor() }));
+    const { servidor } = await previa(produtoExemplo({ ref: null, grade: gradeTamanhoCor() }));
     const cartao = screen.getByRole('article', { name: 'Cartão do produto' });
     expect(within(cartao).getByText('REFS. 1593–1595')).toBeInTheDocument();
     expect(within(cartao).getByText('Coleiras')).toBeInTheDocument();
-    expect(within(cartao).getByRole('img', { name: 'Coleira de teste' })).toHaveAttribute('src', '/img/coleira-teste-0a1b2c3d-800.webp');
+    expect(within(cartao).getByRole('img', { name: 'Coleira de teste' })).toHaveAttribute('src', `/img/coleira-teste-0a1b2c3d-800.webp?site=${servidor.github.cabeca().slice(0, 12)}`);
     expect(within(cartao).getByRole('heading', { name: 'Coleira Teste' })).toBeInTheDocument();
     expect(within(cartao).getByText('Nº 02 a Nº 04')).toBeInTheDocument();
     expect(within(cartao).getByLabelText('Cores: Preto, Azul')).toBeInTheDocument();
@@ -108,12 +114,12 @@ describe('PreVisualizacao — a página do produto (spec §8.4)', () => {
         { arquivo: 'coleira-teste-4e5f6a7b.jpg', alt: 'Verso', pontos: [{ x: 10, y: 20, texto: 'Argola' }] },
       ],
     });
-    await previa(produto);
+    const { servidor } = await previa(produto);
     abrirPagina();
     expect(screen.getByRole('img', { name: 'Frente' })).toBeInTheDocument();
     expect(screen.queryByRole('img', { name: 'Ponto A: Argola' })).toBeNull();
     fireEvent.click(screen.getByRole('button', { name: 'Ver a foto 2 de 2' }));
-    expect(screen.getByRole('img', { name: 'Verso' })).toHaveAttribute('src', '/img/coleira-teste-4e5f6a7b-800.webp');
+    expect(screen.getByRole('img', { name: 'Verso' })).toHaveAttribute('src', `/img/coleira-teste-4e5f6a7b-800.webp?site=${servidor.github.cabeca().slice(0, 12)}`);
     expect(screen.getByRole('img', { name: 'Ponto A: Argola' })).toBeInTheDocument();
     expect(screen.getByRole('button', { name: 'Ver a foto 2 de 2' })).toHaveAttribute('aria-pressed', 'true');
   });
````

- [ ] **Step 2: Rodar e ver falhar**

Run: `npx vitest run src/lib/painel/central.test.ts src/lib/painel/central-publicar.test.ts src/componentes/painel/FotoDoPainel.test.tsx src/componentes/painel/PreVisualizacao.test.tsx`
Expected: FAIL, `Test Files  4 failed (4)` e `Tests  9 failed | 66 passed (75)`:
- os 3 da central: `expected undefined to be 'ccccccccccccccccccccccccccccccccccccc…'`, `expected undefined to be '…'` (o `commitNoAr` não existe) e `expected { fase: 'pronto', …(14) } to match object { fase: 'pronto', commitNoAr: null }`;
- 5 de endereço (`FotoDoPainel` e `PreVisualizacao`): `Expected the element to have attribute: src="/img/…webp?site=…"`, e o recebido vem sem o `?site=`;
- "Processando" some sozinho: `Unable to find role="img" and name "Coleira"`.

- [ ] **Step 3: Implementar**

`src/lib/painel/central.ts`:

````diff
--- a/src/lib/painel/central.ts
+++ b/src/lib/painel/central.ts
@@ -52,6 +52,11 @@ export type Instantaneo = {
   /** Depois de publicar (ou restaurar), não deu para ler o catálogo novo: o que a tela mostra pode ser o de antes. Recarregar resolve. */
   precisaRecarregar: boolean;
   publicacao: EstadoPublicacao;
+  /**
+   * O commit que o site publicado mostra (`/versao.json`), lido ao abrir e a cada consulta da espera; `null` se não deu para
+   * ler. As fotos publicadas vão com ele no endereço (`useUrlDaFoto`): quando o site troca de versão, elas são pedidas de novo.
+   */
+  commitNoAr: string | null;
 };
 
 export type ResultadoDaPublicacao =
@@ -118,6 +123,7 @@ export const INSTANTANEO_INICIAL: Instantaneo = {
   salvo: true,
   precisaRecarregar: false,
   publicacao: { fase: 'ociosa' },
+  commitNoAr: null,
 };
 
 const ACOMPANHAMENTO_PADRAO: NonNullable<DependenciasDaCentral['acompanhamento']> = {
@@ -199,8 +205,17 @@ export function criarCentral({
     if (antes && !igualJson(antes, depois)) agendarGravacao();
   }
 
+  /** Guarda o commit que o site mostra, se mudou (as telas das fotos dependem dele). */
+  function anotarCommitNoAr(commit: string | null) {
+    if (commit && commit !== estado.commitNoAr) definir({ commitNoAr: commit });
+  }
+
   async function iniciar(): Promise<void> {
     definir({ fase: 'carregando', mensagemDeErro: null });
+    // Junto com o estado, sem atrasar a abertura nem impedi-la: sem o versao.json, as fotos usam o commit do catálogo.
+    const versao = Promise.resolve()
+      .then(() => api.versao())
+      .then((v) => v.commit, () => null);
     let bruto;
     try {
       bruto = await api.estado();
@@ -228,6 +243,7 @@ export function criarCentral({
     }
     const reconciliado = guardado ? reconciliar(guardado, base) : null;
     const rascunho = reconciliado?.rascunho ?? rascunhoVazio(base, agora());
+    anotarCommitNoAr(await versao);
     definirRascunho(rascunho, base, {
       fase: 'pronto',
       conflitos: reconciliado?.conflitos ?? [],
@@ -268,6 +284,7 @@ export function criarCentral({
    */
   async function estaNoAr(sha: string, conferidos: Set<string>): Promise<boolean> {
     const { commit } = await api.versao();
+    anotarCommitNoAr(commit);
     if (commit === sha) return true;
     if (!commit || conferidos.has(commit)) return false;
     const cabeca = (await api.estado()).sha;
````

`src/componentes/painel/useUrlDaFoto.ts` (o arquivo inteiro):

````ts
'use client';

import { useEffect, useState } from 'react';
import { urlWebp, type Largura } from '@/lib/imagens/variantes';
import { usePainel } from './ProvedorDoPainel';

/**
 * O endereço para mostrar uma foto no painel (spec §9.4): foto nova, ainda só no rascunho, vem dos bytes guardados (e o
 * endereço é liberado ao sair); foto publicada vem de `/img/`. `null` nos instantes até o endereço dos bytes existir.
 *
 * A foto publicada leva no endereço o commit que o site mostra (`?site=`). Logo depois de publicar, ela ainda não existe e o
 * site responde 404; como `/img/*` fica guardado por um ano, um 404 guardado no endereço de sempre ficaria "Processando" até
 * limpar o navegador (e estragaria a foto no site público, aberto no mesmo navegador). Com o commit no endereço, o 404 fica
 * num endereço que ninguém mais pede: quando a publicação entra no ar, o commit muda e a foto é pedida de novo.
 */
export function useUrlDaFoto(arquivo: string, largura: Largura = 400): string | null {
  const painel = usePainel();
  const bytes = painel.rascunho?.fotos[arquivo];
  const [url, setUrl] = useState<string | null>(null);
  useEffect(() => {
    if (!bytes) {
      setUrl(null);
      return;
    }
    const criada = URL.createObjectURL(bytes);
    setUrl(criada);
    return () => URL.revokeObjectURL(criada);
  }, [bytes]);
  if (bytes) return url;
  const versao = painel.commitNoAr ?? painel.base?.sha;
  return versao ? `${urlWebp(arquivo, largura)}?site=${versao.slice(0, 12)}` : urlWebp(arquivo, largura);
}
````

`src/componentes/painel/useImagemQuebrada.ts`:

````diff
--- a/src/componentes/painel/useImagemQuebrada.ts
+++ b/src/componentes/painel/useImagemQuebrada.ts
@@ -4,7 +4,8 @@ import { useEffect, useState } from 'react';
 
 /**
  * Uma foto publicada cujo build ainda não terminou não existe em `/img/` (spec §9.4): o `<img>` falha e a tela mostra
- * "processando" no lugar dele. Trocar de foto (outro endereço) volta a tentar.
+ * "processando" no lugar dele. Um endereço novo volta a tentar: trocar de foto, ou o site trocar de versão (o endereço da foto
+ * publicada leva o commit no ar; veja `useUrlDaFoto`).
  */
 export function useImagemQuebrada(src: string | null) {
   const [quebrada, setQuebrada] = useState(false);
````

- [ ] **Step 4: Rodar e ver passar**

Run: o mesmo comando do Step 2.
Expected: PASS, `Test Files  4 passed (4)` e `Tests  75 passed (75)`.

- [ ] **Step 5: Tipos, suíte e ponta a ponta**

Run: `npm run typecheck`, depois `npx vitest run`.
Expected: `tsc --noEmit` sem erros; `Test Files  142 passed (142)` e `Tests  1256 passed (1256)`.

Depois, com as portas livres (Global Constraints), `npm run build:teste` e `npx playwright test --workers=4`.
Expected: **111 passando e 32 pulados**. O teste "cria um produto com fotos de verdade, ponto de anatomia arrastado e grade, e publica" (`e2e/painel/telas/fluxo.spec.ts`) continua vendo a foto "(processando)" na lista, agora no endereço com `?site=`: o servidor local ignora a query, como a Cloudflare.

- [ ] **Step 6: Commit**

```bash
git add src/lib/painel/central.ts src/lib/painel/central.test.ts src/lib/painel/central-publicar.test.ts src/componentes/painel/useUrlDaFoto.ts src/componentes/painel/useImagemQuebrada.ts src/componentes/painel/FotoDoPainel.test.tsx src/componentes/painel/PreVisualizacao.test.tsx
git commit -m "fix: o painel pede as fotos publicadas com o commit do site no endereço, e a foto sai do \"Processando\" sozinha quando a publicação entra no ar"
```

### Task 4: `npm run conferir` com a navegação entre páginas e o PDF sem `Content-Length`

**Files:**
- Modify: `scripts/conferir/conferir.ts`
- Test: `scripts/conferir/conferir.test.ts`

**Interfaces:**
- Produces: a lista do `conferirSite` passa de 11 para **12 conferências**, com "Navegação entre páginas (segmentos do Next)" logo depois de "Página inicial". A Tarefa 5 escreve "12 de 12" nos documentos, e a guarda dos documentos compara com o tamanho dessa lista.

O que muda:
- **Navegação entre páginas:** pede `/__next.!KHNpdGUp.__PAGE__.txt` (o segmento da página inicial; `!KHNpdGUp` é o grupo `(site)` em base64) e espera `200`. No Linux da Cloudflare o export grava esse nome; no Windows ele sai em subpastas (por isso o `curl` das Notas da 6a). Sem ele, cada clique carrega a página inteira: o site funciona, mais devagar. A mensagem diz isso;
- **PDF sem `Content-Length`:** o `HEAD` sem o cabeçalho dava `Number(null) = 0` e "1 KB", e passava. Agora baixa o PDF e mede; se não baixar, falha dizendo o status;
- **"Fotos guardadas por um ano"** deixa de pedir uma foto inexistente: com a Tarefa 3, um 404 em cache não atrapalha mais nada (Decisão 3).

- [ ] **Step 1: Escrever os testes**

````diff
--- a/scripts/conferir/conferir.test.ts
+++ b/scripts/conferir/conferir.test.ts
@@ -13,6 +13,7 @@ type Resposta = { status?: number; cabecalhos?: Record<string, string>; corpo?:
 function siteCerto(): Record<string, Resposta> {
   return {
     'GET /': { cabecalhos: { ...HTML, 'x-content-type-options': 'nosniff', 'referrer-policy': 'strict-origin-when-cross-origin' }, corpo: '<html></html>' },
+    'GET /__next.!KHNpdGUp.__PAGE__.txt': { cabecalhos: { 'content-type': 'text/plain; charset=utf-8' }, corpo: '0:{}' },
     'GET /admin': { cabecalhos: PAINEL, corpo: '<html></html>' },
     'GET /admin/produto?id=conferencia': { cabecalhos: PAINEL, corpo: '<html></html>' },
     'GET /p/pagina-que-nao-existe': { status: 404, cabecalhos: HTML, corpo: 'Produto não encontrado' },
@@ -56,6 +57,7 @@ describe('conferirSite', () => {
     expect(falhas(lista)).toEqual([]);
     expect(lista.map((c) => c.item)).toEqual([
       'Página inicial',
+      'Navegação entre páginas (segmentos do Next)',
       'Painel fora dos buscadores',
       'Editor do painel (/admin/produto?id=…)',
       'Página que não existe',
@@ -86,9 +88,17 @@ describe('conferirSite', () => {
     ['PDF completo acima de 8 MB', (s) => void (s['HEAD /pdf/catalogo-completo.pdf'].cabecalhos!['content-length'] = String(9 * 1024 * 1024)), 'PDF completo: 9,0 MB, acima dos 8 MB do critério'],
     ['fotos sem o cache longo', (s) => void (s['GET /img/coleira-0a1b2c3d-400.webp'].cabecalhos = { 'content-type': 'image/webp' }), 'Fotos guardadas por um ano: Cache-Control "(nenhum)", esperado "public, max-age=31536000, immutable"'],
     [
-      'foto que ainda não existe com 404 guardado por um ano (a foto recém-publicada ficaria "Processando" no navegador de quem publicou)',
-      (s) => void (s['GET /img/conferencia-00000000-400.webp'] = { status: 404, cabecalhos: { ...HTML, 'cache-control': 'public, max-age=31536000, immutable' } }),
-      'Fotos guardadas por um ano: uma foto que ainda não existe respondeu 404 com Cache-Control "public, max-age=31536000, immutable": o navegador guardaria o 404 por um ano e a foto recém-publicada ficaria "Processando" até limpar o cache',
+      'sem os arquivos de segmento do Next (o build do Windows os grava em subpastas)',
+      (s) => void delete s['GET /__next.!KHNpdGUp.__PAGE__.txt'],
+      'Navegação entre páginas (segmentos do Next): respondeu 404, esperado 200: sem os arquivos de segmento, cada clique carrega a página inteira (o site funciona, mais devagar); confira se o build foi o da Cloudflare',
+    ],
+    [
+      'PDF sem Content-Length que não baixa',
+      (s) => {
+        delete s['HEAD /pdf/catalogo-completo.pdf'].cabecalhos!['content-length'];
+        s['GET /pdf/catalogo-completo.pdf'] = { status: 503, cabecalhos: HTML, corpo: 'erro' };
+      },
+      'PDF completo: sem Content-Length, e baixar o PDF para medir respondeu 503',
     ],
     ['sitemap com o endereço de teste', (s) => void (s['GET /sitemap.xml'].corpo = '<urlset><url><loc>http://localhost:4173/</loc></url></urlset>'), `SITE_URL no sitemap e no robots.txt: o sitemap não cita ${BASE}/ (confira SITE_URL no build)`],
     ['API sem as Pages Functions (404 do site)', (s) => void delete s['GET /api/estado'], 'API (Pages Functions): respondeu 404 sem JSON: as Pages Functions não estão no ar (confira a pasta functions/ e o _routes.json)'],
@@ -97,6 +107,32 @@ describe('conferirSite', () => {
     expect(falhas(await conferir(mudar))).toEqual([esperado]);
   });
 
+  it('PDF sem Content-Length: baixa o PDF e mede, em vez de dizer "0 B" e passar', async () => {
+    const pedidos: string[] = [];
+    const site = siteCerto();
+    delete site['HEAD /pdf/catalogo-completo.pdf'].cabecalhos!['content-length'];
+    site['GET /pdf/catalogo-completo.pdf'] = { cabecalhos: { 'content-type': 'application/pdf', 'cache-control': 'no-cache' }, corpo: 'x'.repeat(3 * 1024) };
+    const lista = await conferirSite(BASE, buscarDe(site, pedidos));
+    expect(falhas(lista)).toEqual([]);
+    expect(lista.find((c) => c.item === 'PDF completo')?.detalhe).toBe('3 KB (o critério é até 8 MB)');
+    expect(pedidos).toContain('GET /pdf/catalogo-completo.pdf');
+  });
+
+  it('PDF sem Content-Length e acima de 8 MB, medido baixando, falha', async () => {
+    const site = siteCerto();
+    delete site['HEAD /pdf/catalogo-completo.pdf'].cabecalhos!['content-length'];
+    site['GET /pdf/catalogo-completo.pdf'] = { cabecalhos: { 'content-type': 'application/pdf' }, corpo: 'x'.repeat(9 * 1024 * 1024) };
+    expect(falhas(await conferirSite(BASE, buscarDe(site)))).toEqual(['PDF completo: 9,0 MB, acima dos 8 MB do critério']);
+  });
+
+  it('a foto que ainda não existe não é conferida: o painel pede as fotos publicadas com ?site=, e um 404 guardado não o atrapalha', async () => {
+    const pedidos: string[] = [];
+    const site = siteCerto();
+    site['GET /img/conferencia-00000000-400.webp'] = { status: 404, cabecalhos: { ...HTML, 'cache-control': 'public, max-age=31536000, immutable' } };
+    expect(falhas(await conferirSite(BASE, buscarDe(site, pedidos)))).toEqual([]);
+    expect(pedidos.filter((p) => p.includes('conferencia-00000000'))).toEqual([]);
+  });
+
   it('uma conferência que não tem resposta (rede) falha sozinha; as outras seguem', async () => {
     const site = siteCerto();
     const buscar = buscarDe(site);
````

- [ ] **Step 2: Rodar e ver falhar**

Run: `npx vitest run scripts/conferir/conferir.test.ts`
Expected: FAIL, `Tests  6 failed | 14 passed (20)`:
- "um site publicado certo…": `expected [ 'Página inicial', …(10) ] to deeply equal [ 'Página inicial', …(11) ]` (falta "Navegação entre páginas (segmentos do Next)");
- "sem os arquivos de segmento…", "PDF sem Content-Length que não baixa" e "… acima de 8 MB, medido baixando": `expected [] to deeply equal [ Array(1) ]`;
- "PDF sem Content-Length: baixa o PDF e mede…": `expected '1 KB (o critério é até 8 MB)' to be '3 KB (o critério é até 8 MB)'`;
- "a foto que ainda não existe não é conferida…": `expected [ Array(1) ] to deeply equal []` (a conferência de hoje acusa o 404 guardado).

- [ ] **Step 3: Implementar**

````diff
--- a/scripts/conferir/conferir.ts
+++ b/scripts/conferir/conferir.ts
@@ -30,6 +30,17 @@ const CONFERENCIAS: [string, Conferir][] = [
       return [...status(r, 200), ...contem(r, 'x-content-type-options', 'nosniff', 'X-Content-Type-Options: nosniff'), ...contem(r, 'referrer-policy', 'strict-origin-when-cross-origin', 'Referrer-Policy')];
     },
   ],
+  [
+    'Navegação entre páginas (segmentos do Next)',
+    async ({ pedir }) => {
+      // Ao clicar num link, o navegador pede só o pedaço que muda: um arquivo com pontos no nome ("!KHNpdGUp" é o grupo "(site)"
+      // em base64). O build do Linux grava assim; o do Windows grava em subpastas, e aí cada clique carrega a página inteira.
+      const r = await pedir('/__next.!KHNpdGUp.__PAGE__.txt');
+      return r.status === 200
+        ? []
+        : [`${status(r, 200)[0]}: sem os arquivos de segmento, cada clique carrega a página inteira (o site funciona, mais devagar); confira se o build foi o da Cloudflare`];
+    },
+  ],
   [
     'Painel fora dos buscadores',
     async ({ pedir }) => {
@@ -71,7 +82,13 @@ const CONFERENCIAS: [string, Conferir][] = [
     async ({ pedir }) => {
       const r = await pedir('/pdf/catalogo-completo.pdf', { method: 'HEAD' });
       if (r.status !== 200) return status(r, 200);
-      const bytes = Number(r.headers.get('content-length'));
+      let bytes = Number(r.headers.get('content-length') ?? NaN);
+      if (!Number.isFinite(bytes)) {
+        // Sem Content-Length no HEAD (resposta comprimida ou em partes): mede baixando o arquivo, em vez de ler "0".
+        const inteiro = await pedir('/pdf/catalogo-completo.pdf');
+        if (inteiro.status !== 200) return [`sem Content-Length, e baixar o PDF para medir respondeu ${inteiro.status}`];
+        bytes = (await inteiro.arrayBuffer()).byteLength;
+      }
       const erros = [
         ...(r.headers.get('content-type') === 'application/pdf' ? [] : [`tipo "${cabecalho(r, 'content-type')}", esperado "application/pdf"`]),
         ...(bytes > LIMITE_DO_PDF ? [`${tamanhoArquivo(bytes)}, acima dos 8 MB do critério`] : []),
@@ -85,18 +102,10 @@ const CONFERENCIAS: [string, Conferir][] = [
     async ({ pedir, catalogo }) => {
       const arquivo = (await catalogo()).produtos?.[0]?.foto?.arquivo;
       if (!arquivo) return ['o catálogo não tem foto para conferir'];
+      // Só a foto que existe: a que ainda não existe (logo depois de publicar) o painel pede com `?site=<commit>`, então um 404
+      // guardado por um ano fica num endereço que ninguém pede de novo (veja useUrlDaFoto).
       const r = await pedir(urlWebp(arquivo, 400));
-      // O painel pede a foto recém-publicada antes de o build terminar e recebe 404: se o 404 também saísse com o cache de um ano,
-      // o navegador de quem publicou guardaria o 404 e a foto ficaria "Processando" até limpar o cache.
-      const ausente = await pedir(urlWebp('conferencia-00000000.jpg', 400));
-      const cacheDoAusente = ausente.headers.get('cache-control') ?? '';
-      return [
-        ...status(r, 200),
-        ...(r.status === 200 ? cache(r, IMUTAVEL) : []),
-        ...(ausente.status === 404 && /immutable|max-age=[1-9]/.test(cacheDoAusente)
-          ? [`uma foto que ainda não existe respondeu 404 com Cache-Control "${cacheDoAusente}": o navegador guardaria o 404 por um ano e a foto recém-publicada ficaria "Processando" até limpar o cache`]
-          : []),
-      ];
+      return [...status(r, 200), ...(r.status === 200 ? cache(r, IMUTAVEL) : [])];
     },
   ],
   [
````

- [ ] **Step 4: Rodar e ver passar**

Run: `npx vitest run scripts/conferir/conferir.test.ts`
Expected: PASS, `Tests  20 passed (20)`.

- [ ] **Step 5: Tipos e suíte**

Run: `npm run typecheck` e depois `npx vitest run`
Expected: `tsc --noEmit` sem erros; `Test Files  142 passed (142)` e `Tests  1260 passed (1260)`.

- [ ] **Step 6: Commit**

```bash
git add scripts/conferir/conferir.ts scripts/conferir/conferir.test.ts
git commit -m "feat: npm run conferir confere a navegação entre páginas (segmentos do Next) e mede o PDF que vem sem Content-Length"
```

### Task 5: `docs/operacao.md` conferido com as telas de hoje, e a conferência final

**Files:**
- Modify: `docs/operacao.md`, `docs/guia-do-painel.md`, `README.md`
- Test: `scripts/documentos.test.ts`

**Interfaces:**
- Consumes: `conferirSite` de `scripts/conferir/conferir.ts` (Tarefa 4: 12 conferências) e a mensagem `sem-permissao` (Tarefa 1).
- Produces: a seção 2.9 de `docs/operacao.md` ("Conferência final (uma vez)"), que o prompt de passagem e a seção "Depois do merge" citam. A antiga 2.9 vira 2.10 ("Antes de divulgar aos lojistas").

O que muda nos documentos:
- **2.6:** o KV pela página **Workers KV** → **Create instance** (Decisão 2); o segredo como *Secret* ou **Encrypt**; "12 de 12", com o que fazer quando a navegação entre páginas falha (o site funciona: anote e siga);
- **2.8:** os tempos vão para a conferência final, e não "para a fase 6b";
- **2.9 (nova), "Conferência final (uma vez)":** os critérios de sucesso do spec §4 e os testes em aparelho, cada um com **quem faz** e **o que tem de acontecer**. São 7 itens de critério (PageSpeed, tempo, cadastro pela loja, pedido em 3 minutos, PDF, custo, CPU), 9 de aparelho (o "0" no iOS, WhatsApp curto e longo, câmera, HEIC, 25 MB, Safari privado, leitor de tela, 320 px) e um conflito de verdade, opcional;
- **3:** o log tem *View details* e não fica guardado; exemplos das linhas `Erro do GitHub em …` e do que cada uma quer dizer;
- **4:** com o token vencido, o painel **não abre** (o Minor do `operacao.md:164`); o site público continua no ar;
- **6:** "12 de 12";
- **9:** por que 10.000 iterações (Decisão 5);
- **10:** a linha do token sem permissão, com o conserto pelo GitHub (o valor do token não muda);
- **guia do painel:** a foto "Processando" volta sozinha quando aparece **No ar ✓**;
- **README:** o `conferir` com 12 conferências.

E a guarda dos documentos ganha dois testes:
- toda contagem "N de N" citada é o número de conferências que o `npm run conferir` faz;
- toda mensagem entre aspas na coluna "O que aparece" da tabela "Problemas comuns" existe no código (`src/` e `scripts/`, sem os testes).

- [ ] **Step 1: Escrever os testes**

````diff
--- a/scripts/documentos.test.ts
+++ b/scripts/documentos.test.ts
@@ -1,6 +1,7 @@
 import fs from 'node:fs';
 import path from 'node:path';
 import { describe, expect, it } from 'vitest';
+import { conferirSite } from './conferir/conferir';
 
 /** Os documentos entregues (spec §15). Cada tarefa de documentação acrescenta o seu. */
 const DOCUMENTOS = ['docs/operacao.md', 'docs/guia-do-painel.md', 'README.md'];
@@ -32,4 +33,33 @@ describe.each(DOCUMENTOS)('%s', (arquivo) => {
     expect(texto).not.toMatch(/pbkdf2\$\d+\$[A-Za-z0-9+/=]{16,}\$[A-Za-z0-9+/=]{20,}/);
     expect(texto).not.toMatch(/dash\.cloudflare\.com\/[0-9a-f]{32}/);
   });
+
+  it('a contagem do "npm run conferir" citada ("N de N") é a que o script faz', async () => {
+    const total = (await conferirSite('https://exemplo.dev', () => Promise.reject(new TypeError('sem rede')))).length;
+    const citadas = [...ler(arquivo).matchAll(/\b(\d+) de \1\b/g)].map((m) => Number(m[1]));
+    expect(citadas.filter((n) => n !== total)).toEqual([]);
+  });
+});
+
+/** O texto de todo o código que roda (sem os testes), para conferir as mensagens que os documentos citam. */
+function textoDoCodigo(): string {
+  return ['src', 'scripts']
+    .flatMap((pasta) => (fs.readdirSync(pasta, { recursive: true }) as string[]).map((arquivo) => path.join(pasta, arquivo)))
+    .filter((arquivo) => /\.tsx?$/.test(arquivo) && !/\.test\.tsx?$/.test(arquivo))
+    .map((arquivo) => fs.readFileSync(arquivo, 'utf8'))
+    .join('\n');
+}
+
+describe('docs/operacao.md, "Problemas comuns"', () => {
+  it('toda mensagem citada entre aspas na coluna "O que aparece" é uma mensagem que o código mostra de verdade', () => {
+    const secao = ler('docs/operacao.md').split('## 10. Problemas comuns')[1] ?? '';
+    const primeiraColuna = secao
+      .split('\n')
+      .filter((linha) => linha.startsWith('| ') && !linha.startsWith('| O que aparece') && !linha.startsWith('|---'))
+      .map((linha) => linha.split('|')[1]);
+    const citadas = primeiraColuna.flatMap((celula) => [...celula.matchAll(/"([^"]+)"/g)].map((m) => m[1].replace(/…$/, '').trim()));
+    expect(citadas.length).toBeGreaterThan(5);
+    const codigo = textoDoCodigo();
+    expect(citadas.filter((mensagem) => !codigo.includes(mensagem))).toEqual([]);
+  });
 });
````

- [ ] **Step 2: Rodar e ver falhar**

Run: `npx vitest run scripts/documentos.test.ts`
Expected: FAIL, `Tests  1 failed | 15 passed (16)`: "a contagem do "npm run conferir" citada ("N de N") é a que o script faz" em `docs/operacao.md` (recebe `[11, 11]`, que ainda diz "11 de 11"). A guarda das mensagens já passa: as mensagens de hoje existem no código; ela pega quem trocar uma (mutação conferida no protótipo).

- [ ] **Step 3: Mudar os documentos**

`docs/operacao.md`:

````diff
--- a/docs/operacao.md
+++ b/docs/operacao.md
@@ -102,8 +102,8 @@ Siga na ordem. Depois de cada passo, o **Confira** diz o que tem de aparecer; se
 
 ### 2.6 Segredos, variáveis e KV das Functions
 
-1. **Workers & Pages** → **KV** → **Create namespace** → `catalogo-limites`.
-2. No projeto: **Settings** → **Bindings** → **Add** → **KV namespace**: *Variable name* `LIMITES`, namespace `catalogo-limites` (em **Production**).
+1. Abra a página **Workers KV** (no menu lateral; se não achar, digite "KV" na busca do painel da Cloudflare) → **Create instance** → nome `catalogo-limites` → **Create**.
+2. No projeto (**Workers & Pages** → o projeto): **Settings** → **Bindings** → **Add** → **KV namespace**: *Variable name* `LIMITES`, *KV namespace* `catalogo-limites` (em **Production**).
 3. **Settings** → **Variables and Secrets** → **Production** → **Add**:
 
    | Nome | Tipo | Valor |
@@ -115,7 +115,8 @@ Siga na ordem. Depois de cada passo, o **Confira** diz o que tem de aparecer; se
    | `GITHUB_BRANCH` | Text | `main` |
    | `NEXT_PUBLIC_URL_DAS_IMPLANTACOES` | Text | o endereço da página **Deployments** do projeto (copie da barra do navegador) |
 
-   O último é o link "Ver as implantações na Cloudflare" que o painel mostra quando uma publicação não entra no ar.
+   - **Secret** é o valor guardado cifrado: no formulário, escolha o tipo *Secret* ou clique em **Encrypt** (o nome muda conforme a versão do painel). Depois de salvo, ninguém vê o valor, nem você. **Text** é o tipo comum (*Plaintext*).
+   - O último é o link "Ver as implantações na Cloudflare" que o painel mostra quando uma publicação não entra no ar.
 4. **Settings** → **Build** → **Build cache** → **Enable** (os builds ficam mais rápidos).
 5. Variáveis novas só valem para os próximos deploys: **Deployments** → o último de *Production* → **⋯** → **Retry deployment**.
 
@@ -125,7 +126,10 @@ Siga na ordem. Depois de cada passo, o **Confira** diz o que tem de aparecer; se
 npm run conferir -- https://<projeto>.pages.dev
 ```
 
-Tem de terminar em **"11 de 11 conferências passaram."** Se "Variáveis do painel na Cloudflare" falhar, a mensagem diz quais faltam; se "API (Pages Functions)" falhar com 404, as Functions não foram publicadas (confira se a pasta `functions/` está no repositório e o log do build).
+Tem de terminar em **"12 de 12 conferências passaram."**
+- Se "Variáveis do painel na Cloudflare" falhar, a mensagem diz quais faltam.
+- Se "API (Pages Functions)" falhar com 404, as Functions não foram publicadas: confira se a pasta `functions/` está no repositório e o log do build.
+- Se só "Navegação entre páginas (segmentos do Next)" falhar, o site funciona (cada clique carrega a página inteira, um pouco mais devagar): anote e siga; quem cuida do código vê depois.
 
 ### 2.7 Entrar no painel
 
@@ -141,9 +145,41 @@ Tem de terminar em **"11 de 11 conferências passaram."** Se "Variáveis do pain
 3. Confira o subtítulo novo na página inicial.
 4. Em **Histórico**, use **Desfazer a última publicação** e espere o "No ar ✓" outra vez.
 
-**Confira:** o site volta ao subtítulo de antes; o histórico do GitHub tem os dois commits ("Painel: altera Configurações" e "Painel: volta o catálogo para a versão…"). Guarde os dois tempos: a fase 6b usa.
+**Confira:** o site volta ao subtítulo de antes; o histórico do GitHub tem os dois commits ("Painel: altera Configurações" e "Painel: volta o catálogo para a versão…"). Guarde os dois tempos: a conferência final (2.9) usa.
 
-### 2.9 Antes de divulgar aos lojistas
+### 2.9 Conferência final (uma vez)
+
+Depois de 2.8 e antes de divulgar. Cada linha diz quem faz e o que tem de acontecer. Anote numa cópia desta lista o que sair diferente: é o que falta corrigir. Nada aqui pede senha ou token além de entrar no painel.
+
+**Os critérios de sucesso do catálogo:**
+
+| # | O que fazer | Quem | Tem de acontecer |
+|---|---|---|---|
+| 1 | Em https://pagespeed.web.dev/, com a opção **Celular** (*Mobile*), medir as 5 páginas: `/`, `/linha/pet`, `/p/coleira-dupla-de-polipropileno`, `/p/bainha-couro-para-facao` e `/pedido` (com o endereço `https://<projeto>.pages.dev` na frente) | quem cuida do site, ou o agente pelo navegador | **Desempenho** e **Acessibilidade** com 90 ou mais em todas. A medida varia uns pontos: se uma ficar abaixo, meça de novo e anote os dois números |
+| 2 | Os tempos de 2.8 | quem cuida do site | do clique em **Publicar agora** até o **No ar ✓**, até 5 minutos |
+| 3 | Cadastrar um produto de teste com uma foto e grade, publicar, ver no site e no PDF completo; depois excluir e publicar de novo | a pessoa da loja, só com o guia do painel | consegue sozinha; o produto aparece no site e no PDF em até 5 minutos; a foto mostra "Processando" logo depois de publicar e aparece sozinha quando chega o **No ar ✓** |
+| 4 | Montar e enviar um pedido de 3 produtos e 35 unidades, uma vez no celular e outra no computador | alguém de fora da loja (um lojista de confiança) | menos de 3 minutos em cada |
+| 5 | A linha "PDF completo" do `npm run conferir` | quem cuida do site | até 8 MB |
+| 6 | Custo: na Cloudflare, **Manage Account** → **Billing**; no GitHub, a organização → **Settings** → **Billing and licensing** (em telas antigas, *Billing and plans*) | quem cuida do site | as duas no plano **Free**, sem cartão cadastrado |
+| 7 | CPU das Functions: sair e entrar no painel umas 10 vezes e abrir as telas; no dia seguinte, **Workers & Pages** → o projeto → **Functions Metrics** | quem cuida do site | "CPU time per execution" com mediana até uns 8 ms e *Exceeded resources* em zero. Se passar, siga a seção 9 |
+
+**Em aparelho de verdade (um Android com o Chrome e um iPhone com o Safari), feito por quem cuida do site:**
+
+| # | O que fazer | Tem de acontecer |
+|---|---|---|
+| 8 | No site, num produto com grade, tocar numa célula com "0" e digitar 3 | a célula fica com "3" (o 3 substitui o 0, não vira "03" nem "30"), principalmente no iPhone |
+| 9 | Um pedido pequeno, com **Enviar pelo WhatsApp** | o WhatsApp abre na conversa com o número da loja, com a mensagem pronta |
+| 10 | Um pedido grande: muitos tamanhos e cores, até a mensagem passar de 3.000 caracteres | aparece "A mensagem ficou longa para ir direto no link. Ela já foi copiada: cole a mensagem na conversa do WhatsApp."; o WhatsApp abre sem texto e, ao colar, vem a mensagem inteira |
+| 11 | No painel, num produto, **Tirar foto** | a câmera abre; a foto entra no produto já em pé |
+| 12 | No iPhone, escolher uma foto da galeria (as do iPhone são HEIC) | a foto entra normalmente (o iPhone a converte), ou aparece "Este navegador não consegue abrir esta foto (um HEIC do iPhone, por exemplo). Exporte a foto como JPG e envie de novo."; nunca uma foto quebrada |
+| 13 | No computador, uma foto com mais de 25 MB | "A foto tem N MB e o limite é de 25 MB. Reduza a foto antes de enviar." |
+| 14 | No iPhone, o painel numa aba privada do Safari: entrar, editar um produto e recarregar a aba | o painel funciona e publica; ao recarregar, ou o rascunho continua, ou o painel avisa "Este navegador não permite guardar o rascunho: ele se perde se você fechar a página." Nunca perde a edição sem avisar |
+| 15 | Com o leitor de tela (TalkBack no Android, VoiceOver no iPhone): a lista de produtos do painel e a grade de um produto no site | cada item é lido com o nome; os botões ↑ e ↓ dizem o que fazem; cada célula da grade diz o tamanho e a cor |
+| 16 | O painel num celular de tela estreita (como um iPhone SE) | nada fica cortado e a página não rola para o lado |
+
+**Opcional, um conflito de verdade:** no painel, mude o nome de um produto sem publicar. Em outra aba, no GitHub, abra `content/produtos/<id>.json` desse produto → o lápis (*Edit*) → mude o `"resumo"` → **Commit changes**. Volte ao painel e recarregue: aparece o conflito, com "Manter a minha versão" e "Descartar minhas alterações neste item". Escolha uma, publique e, se quiser, use **Desfazer a última publicação**.
+
+### 2.10 Antes de divulgar aos lojistas
 
 - **Obrigatório:** a loja confirma que o WhatsApp **(49) 3555-2636** recebe mensagens (é para lá que os pedidos vão). Se for outro número, mude em **Configurações** pelo painel.
 - **Pode ser depois:** as pendências do spec §17 (cores reais das coleiras de polipropileno, referências por tamanho, cintos 16911 e 894, divergências das refs. 1547, 1690 e 1667, fotos novas). A loja resolve todas pelo painel; os marcadores "a revisar" só aparecem lá.
@@ -157,11 +193,13 @@ Tem de terminar em **"11 de 11 conferências passaram."** Se "Variáveis do pain
 - **Juntar alterações antes de publicar.** Cada publicação é um build, e o plano gratuito tem 500 por mês.
 - **Conflito se resolve item por item.** Se outra publicação mexeu num item que o rascunho também mexeu, o painel mostra o conflito com duas saídas: "Manter a minha versão" ou "Descartar minhas alterações neste item".
 - **Testes ponta a ponta:** rodam sobre a cópia fixa do conteúdo inicial (`npm run build:teste`), não sobre o `content/` de hoje.
-- **Logs da API:** **Workers & Pages** → projeto → **Deployments** → o deploy → **Functions** → **Begin log stream**. Os erros do GitHub aparecem como `Erro do GitHub em <operação>: HTTP <status> (<tipo>) — <mensagem do GitHub>`; o token nunca aparece no log.
+- **Logs da API:** **Workers & Pages** → projeto → **Deployments** → o deploy → **View details** → **Functions** → **Begin log stream**. O log não fica guardado: só aparece o que acontece com a página aberta, então abra o log e repita o que deu erro.
+  - Os erros do GitHub aparecem como `Erro do GitHub em <operação>: HTTP <status> (<tipo>) — <mensagem do GitHub>`; o token nunca aparece no log.
+  - Exemplos: `HTTP 401 (autenticacao) — Bad credentials` é o token vencido ou apagado (seção 4); `HTTP 403 (sem-permissao) — Resource not accessible by personal access token (permissões aceitas: contents=write)` é o token sem a permissão (seção 10); `HTTP 404 (nao-encontrado)` é o `GITHUB_REPO` errado ou o token sem o repositório.
 
 ## 4. Renovar o token do GitHub (todo ano)
 
-Quando o token vence, o painel abre mas não publica, e mostra "A conexão com o GitHub expirou. Avise quem cuida do site…". Renove uma semana antes:
+Quando o token vence, o painel não abre: mostra "Não foi possível abrir o painel" e "A conexão com o GitHub expirou. Avise quem cuida do site…". O site público continua no ar. Renove uma semana antes:
 
 1. Gere um token novo como no passo 2.3 (ou use **Regenerate token** no token atual).
 2. Na Cloudflare: **Settings** → **Variables and Secrets** → **Production** → `GITHUB_TOKEN` → **Edit** → cole o novo → **Save**.
@@ -187,7 +225,7 @@ Quando o token vence, o painel abre mas não publica, e mostra "A conexão com o
    - Se o DNS do domínio estiver na Cloudflare, a Cloudflare cria o registro sozinha.
    - Se estiver em outro lugar, crie no provedor o registro **CNAME** que a Cloudflare mostrar (`catalogo` → `<projeto>.pages.dev`) e espere a verificação (de minutos a horas).
 2. Troque `SITE_URL` (Production e Preview) pelo endereço novo, com `https://`, e use **Retry deployment**: os QR codes dos PDFs, o sitemap e as prévias dos links passam a usar o domínio.
-3. `npm run conferir -- https://catalogo.realacessoriosloja.com.br` tem de dar 11 de 11.
+3. `npm run conferir -- https://catalogo.realacessoriosloja.com.br` tem de dar 12 de 12.
 4. No painel, entre de novo (a sessão é por endereço).
 5. **Regra contra tentativas em rajada** (só com a zona do domínio na Cloudflare): **Security** → **WAF** → **Rate limiting rules** → **Create rule**:
    - *If incoming requests match:* **URI Path** *equals* `/api/login`;
@@ -220,6 +258,7 @@ O endereço `<projeto>.pages.dev` continua funcionando. Para mandar quem chega p
 
 - **Onde ver:** **Workers & Pages** → projeto → **Functions Metrics**: "CPU time per execution" (mediana e percentis) e "Invocation Statuses" (*Exceeded Resources* tem de ficar em zero).
 - **A senha é a parte cara:** o PBKDF2 do login. O número de iterações vai dentro do hash (`pbkdf2$10000$…`, padrão 10.000).
+- **Por que 10.000:** no computador de desenvolvimento, o PBKDF2 com 10.000 iterações gasta de 2 a 3 ms; a Cloudflare usa a mesma criptografia nativa do navegador (WebCrypto), então o login deve ficar bem abaixo dos 10 ms do plano gratuito. A conferência final (2.9, item 7) confirma com o número de verdade.
 - **Se o login passar de uns 8 ms de mediana, ou aparecer *Exceeded Resources*,** gere o hash com menos iterações e troque o `ADMIN_SENHA_HASH` (seção 5):
 
   ```bash
@@ -232,6 +271,7 @@ O endereço `<projeto>.pages.dev` continua funcionando. Para mandar quem chega p
 | O que aparece | Causa provável | O que fazer |
 |---|---|---|
 | "A conexão com o GitHub expirou" | token vencido ou apagado | seção 4 |
+| "O token do GitHub não tem a permissão de que o painel precisa" | o token não tem *Contents: Read and write* (sem leitura, o painel não abre; só com leitura, abre mas não publica) | GitHub → **Settings** → **Developer settings** → **Fine-grained tokens** → `catalogo-painel` → **Edit** → *Contents: Read and write* → **Update**. O valor do token não muda: a Cloudflare não precisa de nada |
 | "Não encontramos o repositório ou a branch no GitHub" | `GITHUB_REPO` ou `GITHUB_BRANCH` errados, ou token sem acesso ao repositório | confira as variáveis e o token (seção 2.3) |
 | "O GitHub pediu uma pausa" | limite de requisições do GitHub | espere alguns minutos |
 | "A publicação não entrou no ar" (depois de 10 minutos) | o build falhou; o site continua na versão anterior | abra o link das implantações, leia o log do build e, se preciso, volte uma versão (seção 7) |
````

`docs/guia-do-painel.md`:

````diff
--- a/docs/guia-do-painel.md
+++ b/docs/guia-do-painel.md
@@ -47,7 +47,7 @@ Clique em **Escolher fotos** (ou, no celular, **Tirar foto**). O painel diminui
 - A **primeira foto é a capa** (a do cartão e do PDF). Use ↑ e ↓ para mudar a ordem.
 - O **texto alternativo** descreve a foto para quem não consegue vê-la. É obrigatório.
 - Fotos de até 25 MB. Foto do iPhone em HEIC que o navegador não abre: exporte como JPG e envie de novo.
-- Uma foto nova fica marcada como "Nova, ainda não publicada" até você publicar. Logo depois de publicar, ela aparece como "Processando" por alguns minutos.
+- Uma foto nova fica marcada como "Nova, ainda não publicada" até você publicar. Logo depois de publicar, ela aparece como "Processando" por alguns minutos, e volta sozinha quando aparece **No ar ✓**.
 
 ## 5. Pontos de anatomia
````

`README.md`:

````diff
--- a/README.md
+++ b/README.md
@@ -64,7 +64,7 @@ Abra `http://127.0.0.1:4175/admin` e entre com essa senha. `PAINEL_CONTEUDO=scri
 | `npm run servir` | serve `out/` na porta 4173 |
 | `npm run painel:local` | painel e API locais, com GitHub de mentira, na porta 4175 (exige `PAINEL_SENHA`) |
 | `npm run gerar-hash-senha` | gera o `ADMIN_SENHA_HASH` a partir da senha do painel ([Operação](docs/operacao.md#5-trocar-a-senha-do-painel)) |
-| `npm run conferir -- <url>` | confere o site publicado, só lendo (cabeçalhos, páginas, versão, PDF, API) |
+| `npm run conferir -- <url>` | confere o site publicado, só lendo (cabeçalhos, páginas, navegação, versão, PDF, API): 12 conferências |
 | `npm run guia:capturas` | refaz as imagens do guia do painel (depois de `npm run build:teste`) |
 | `npm run logos` | refaz os logos, o ícone do site e o `favicon.ico` a partir do logo original |
 | `npm run importar` | a importação do protótipo (fase 1; não roda de novo) |
````

- [ ] **Step 4: Rodar e ver passar**

Run: `npx vitest run scripts/documentos.test.ts`
Expected: PASS, `Tests  16 passed (16)`.

- [ ] **Step 5: Tipos e suíte**

Run: `npm run typecheck` e depois `npx vitest run`
Expected: `tsc --noEmit` sem erros; `Test Files  142 passed (142)` e `Tests  1264 passed (1264)`.

- [ ] **Step 6: Commit**

```bash
git add docs/operacao.md docs/guia-do-painel.md README.md scripts/documentos.test.ts
git commit -m "docs: operação conferida com as telas atuais da Cloudflare e do GitHub, com a conferência final (critérios e aparelhos) e a guarda das mensagens citadas"
```

### Task 6: Conferência final, com as Functions no runtime da Cloudflare

Sem código novo. Prova que a branch está pronta para o João publicar.

**Files:** nenhum (só leitura e comandos; os arquivos temporários ficam fora do projeto).

- [ ] **Step 1: Tipos e suíte**

Run: `npm run typecheck` e depois `npx vitest run`
Expected: `tsc --noEmit` sem erros; `Test Files  142 passed (142)` e `Tests  1264 passed (1264)`. Se só `scripts/pdf/gerar.test.ts` ou `TelaDeHistorico.test.tsx` estourar os 20 s, rode o arquivo sozinho (Global Constraints).

- [ ] **Step 2: Build de produção**

Run: `npm run build`
Expected: termina com a lista de rotas do Next; no começo, "Conteúdo válido: 16 produtos", "PDFs prontos: 3 arquivo(s)" (completo com 12 páginas, Linha Profissional com 8, Linha Pet com 6) e "Índices prontos". São as mesmas 33 páginas da `main`.

- [ ] **Step 3: Ponta a ponta**

Run: as portas (Global Constraints), `npm run build:teste` e `npx playwright test --workers=4`
Expected: **111 passando e 32 pulados**.

- [ ] **Step 4: Nada do site público, do conteúdo ou das dependências mudou**

Run:

```bash
git diff --stat main -- 'src/app/(site)' src/componentes/inicio src/componentes/layout src/componentes/pedido src/componentes/produto src/componentes/vitrine src/componentes/grade src/componentes/comum src/lib/conteudo src/lib/grade src/lib/pedido src/lib/imagens src/lib/site src/lib/busca src/lib/pdf src/lib/texto public content scripts/fixtures package.json package-lock.json functions
```

Expected: nenhuma linha (as páginas públicas saem iguais às da `main`, salvo a data do build nos PDFs).

- [ ] **Step 5: As Functions empacotam no formato da Cloudflare**

Run (Git Bash; a pasta de saída fica fora do projeto):

```bash
export WRANGLER_SEND_METRICS=false
npx --yes wrangler@4.147.0 pages functions build functions --outdir "$TEMP/funcoes-6b"
```

Expected: `⛅️ wrangler 4.147.0` e `✨ Compiled Worker successfully`; a pasta tem um `index.js` de uns 57 KB. Se o `npx` parar em `npm error code ECOMPROMISED` / `Lock compromised` (a trava do cache do `npx` com o disco lento pelo antivírus), rode o mesmo comando de novo: no protótipo, a segunda vez passou.

- [ ] **Step 6: A API no workerd, com segredos de mentira**

Serve o `out/` que estiver na pasta (o do Step 3, `build:teste`; o de produção do Step 2 também). Escreva este script **fora do projeto** (por exemplo, `$TEMP/workerd-6b.sh`, com a ferramenta de escrita) e rode com `bash "$TEMP/workerd-6b.sh"` na pasta do projeto. A senha, o segredo e o token são de mentira, só desta conferência, e não vão para arquivo nenhum do projeto:

```bash
#!/usr/bin/env bash
# A API do painel no workerd (o runtime da Cloudflare), com segredos de mentira.
export WRANGLER_SEND_METRICS=false
LOG="$TEMP/wrangler-6b.log"
SENHA='conferencia-local-6b'
HASH=$(printf '%s' "$SENHA" | npm run --silent gerar-hash-senha 2>/dev/null | sed -n 's/^ADMIN_SENHA_HASH=//p')
npx --yes wrangler@4.147.0 pages dev out --port 8788 --ip 127.0.0.1 --kv LIMITES \
  --binding "ADMIN_SENHA_HASH=$HASH" "SESSAO_SEGREDO=segredo-de-conferencia-local-0123456789" \
  "GITHUB_TOKEN=token-de-mentira" "GITHUB_REPO=loja/catalogo" "GITHUB_BRANCH=main" > "$LOG" 2>&1 &
for i in $(seq 1 120); do grep -q "Ready on" "$LOG" && break; sleep 1; done
grep -m1 "Ready on" "$LOG" || { echo "não subiu"; tail -30 "$LOG"; exit 1; }

B=http://127.0.0.1:8788
O="Origin: $B"
J="Content-Type: application/json"
echo "--- 1. estado sem sessão"
curl -s -w " [%{http_code}]\n" "$B/api/estado"
echo "--- 2. senha errada (tempo)"
curl -s -o /dev/null -w "[%{http_code}] %{time_total}s\n" -H "$O" -H "$J" -d '{"senha":"senha-errada-123"}' "$B/api/login"
echo "--- 3. senha certa"
CABECALHOS=$(curl -s -D - -o /dev/null -H "$O" -H "$J" -d "{\"senha\":\"$SENHA\"}" "$B/api/login" | tr -d '\r')
echo "$CABECALHOS" | grep -E "^HTTP"
echo "$CABECALHOS" | grep -i "^set-cookie" | sed 's/ra_sessao=[^;]*/ra_sessao=<valor>/'
COOKIE=$(echo "$CABECALHOS" | sed -n 's/^[Ss]et-[Cc]ookie: \(ra_sessao=[^;]*\).*/\1/p')
echo "--- 4. estado com sessão (o GitHub de verdade, com o token de mentira)"
curl -s -w " [%{http_code}]\n" -H "Cookie: $COOKIE" "$B/api/estado"
echo "--- 5. sair"
curl -s -o /dev/null -w "[%{http_code}]\n" -H "$O" -H "$J" -X POST -H "Cookie: $COOKIE" "$B/api/logout"
echo "--- 6. npm run conferir"
npm run --silent conferir -- "$B"
echo "--- log do wrangler"
grep -E "Erro do GitHub" "$LOG"
```

Expected:
- 1: `{"erro":"nao-autenticado","mensagem":"Entre com a senha para continuar."} [401]`;
- 2: `[401]` em pouco mais de 1 s (no protótipo, `1.13s`);
- 3: `HTTP/1.1 204 No Content` e `Set-Cookie: ra_sessao=<valor>; Max-Age=604800; Path=/; HttpOnly; Secure; SameSite=Strict`;
- 4: `{"erro":"github-token","mensagem":"A conexão com o GitHub expirou. Avise quem cuida do site: o token do GitHub precisa ser renovado (passo a passo em docs/operacao.md)."} [502]`;
- 5: `[204]`;
- 6: `9 de 12 conferências passaram.`, com exatamente estas 3 falhas, que só passam na Cloudflare:
  - "Navegação entre páginas (segmentos do Next)" (o build do Windows grava os segmentos em subpastas);
  - "Versão no ar (versao.json)" (sem `CF_PAGES_COMMIT_SHA` no build local);
  - "SITE_URL no sitemap e no robots.txt" (o build local usa `localhost:4173`).

  "PDF completo" passa com `1,7 MB`: o `wrangler` responde o `HEAD` sem `Content-Length`, e a conferência mede baixando;
- o log: `Erro do GitHub em POST graphql: HTTP 401 (autenticacao) — Bad credentials`.

Depois **encerre tudo**: matar só o `npx` deixa o `workerd.exe` escutando a porta sem responder, e um `curl` nela fica esperando para sempre. No PowerShell:

```powershell
Get-CimInstance Win32_Process -Filter "Name='node.exe'" | Where-Object { $_.CommandLine -like '*wrangler*' } | ForEach-Object { Stop-Process -Id $_.ProcessId -Force }
Get-Process workerd -ErrorAction SilentlyContinue | Stop-Process -Force
(netstat -ano | Select-String ':8788').Count
```

Expected: `0`. Apague `$TEMP/funcoes-6b`, `$TEMP/workerd-6b.sh`, `$TEMP/wrangler-6b.log` e a pasta `.wrangler/` do projeto (está no `.gitignore`). `git status --short` não pode mostrar nada novo.

- [ ] **Step 7: Sem segredo no histórico da branch**

Run (aspas simples: com aspas duplas, o Git Bash leria `$[` como conta):

```bash
git log -p main..HEAD | grep -nE 'github_pat_[A-Za-z0-9_]{20,}|ghp_[A-Za-z0-9]{30,}|pbkdf2\$[0-9]+\$[A-Za-z0-9+/=]{16,}\$|dash\.cloudflare\.com/[0-9a-f]{32}'
```

Expected: nenhuma linha (os testes só citam as expressões, que estas não pegam).

---

## Depois do merge: pôr no ar

Nada daqui é tarefa de código. A ordem:

1. **Do João:** `docs/operacao.md`, seções 2.1 a 2.8, na ordem, cada uma com o seu **Confira**. É ele quem cria as contas, o token, os segredos e o KV; nada disso passa pelo agente.
2. **Do agente (só leitura), quando o João disser o endereço `https://<projeto>.pages.dev`:**
   - `npm run conferir -- https://<projeto>.pages.dev`: tem de terminar em "12 de 12 conferências passaram.". Se alguma falhar, a própria linha diz o que fazer; as seções 2.6 e 10 de `docs/operacao.md` também;
   - o PageSpeed (item 1 da 2.9): `https://pagespeed.web.dev/`, **Celular**, as 5 páginas, anotando desempenho e acessibilidade (≥ 90);
   - o agente não entra no painel, não vê a Cloudflare nem o GitHub do João, e não recebe senha nem token.
3. **Do João:** o resto da conferência final (2.9): os tempos, o cadastro pela loja, o pedido em 3 minutos, o custo, o CPU e os aparelhos. Depois, 2.10: a loja confirma o WhatsApp (49) 3555-2636 antes de divulgar.
4. **Se algo sair diferente do esperado:** o João anota (o item, o que apareceu, o print). Cada achado vira uma correção pequena, com teste, numa branch própria. Se nada sair diferente, o catálogo está pronto e não há fase 7.

## Ao final da fase

- A branch `fase-6b-pronto` com 5 commits (Tarefas 1 a 5) sobre a `main` com este plano, mais a revisão independente.
- **Merge na `main` só com o OK do João.**
- **Próximo passo, do João:** `docs/operacao.md`, seção 2, do começo ao fim (agora com a conferência final em 2.9).
