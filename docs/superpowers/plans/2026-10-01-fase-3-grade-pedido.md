# Fase 3: Grade e pedido, plano de implementação

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Entregar a grade de pedido na página de produto (planilha no computador e sanfona no celular, além das formas sem eixos e com um eixo), o pedido salvo no navegador e reconciliado com o `/catalogo.json`, o botão "Pedido" no cabeçalho, o selo "No pedido" nos cartões e a página `/pedido` com o formulário do lojista e o envio pelo WhatsApp.

**Architecture:** O site continua 100% estático (`output: 'export'`), e o pedido existe só no navegador. A lógica pura fica em `src/lib`, com testes ao lado:
- `grade/` ganha a visão da grade, as quantidades e a navegação da planilha;
- `pedido/` (novo) tem o modelo do pedido, a store sobre o `localStorage` (`armazem.ts`, lida com `useSyncExternalStore`), a reconciliação, o CNPJ, o resumo e a mensagem do WhatsApp.

Os componentes cliente ficam em `src/componentes/grade/` e `src/componentes/pedido/`. A `SecaoGrade` continua Server Component e só passa dados simples (`VisaoGrade`) para a grade. No HTML estático e na hidratação o pedido é vazio e a grade é a sanfona; logo depois entram o pedido salvo e, a partir de 900 px, a planilha.

**Tech Stack:** as mesmas versões das fases 1 e 2: Next.js 16.3.8, React 19.3.0, TypeScript 6.0.3, Tailwind CSS 4.3.3, zod 4.6.5, Vitest 5.0.3 (+ jsdom 30.1.1 e Testing Library), Playwright 1.63.0 e @axe-core/playwright 4.13.0. **Nenhuma dependência nova.** O spec §5.2 cita o zustand, mas a store própria foi aprovada (Decisão 1).

**Spec:** `docs/superpowers/specs/2026-10-01-catalogo-real-acessorios-design.md`. Esta fase cobre a seção 16, item 3:

- §6.3 (quantidades de 0 a 9999 por célula);
- §7.5 (acessibilidade da grade);
- §8.1 (botão "Pedido" no cabeçalho e rota `/pedido`);
- §8.3 (selo "No pedido");
- §8.4 (`?ref=` também na grade);
- §8.5 e §8.7;
- as linhas de §12 sobre mensagem grande, pedido com itens que saíram do catálogo e `localStorage` indisponível;
- os testes de §14 que tratam da grade e do pedido.

**Ponto de partida:** a `main` no commit `3c7e792`. As fases 1 e 2 estão integradas, com 198 testes unitários em 45 arquivos e 53 testes ponta a ponta passando.

**Como este plano foi conferido:** todo o código abaixo foi montado e rodado numa cópia descartável da `main` antes de virar plano. Resultado: 321 testes unitários, `tsc` sem erros, `npm run build` e 65 testes ponta a ponta (desktop e celular) passando. A cópia foi apagada; nada disso está na `main`.

**Fora desta fase (vêm nos próximos planos):**

- PDFs e o menu "PDF ↓" (fase 4);
- painel `/admin` e API (fase 5);
- publicação na Cloudflare e a validação do `LIMITE_MENSAGEM_WHATSAPP` em aparelhos reais (fase 6).

## Decisões desta fase

Fechadas com o João em 01/10/2026, porque o spec deixava em aberto:

1. **Onde mora o pedido.** Numa store própria (`src/lib/pedido/armazem.ts`), que os componentes leem com `useSyncExternalStore`. O spec §5.2 cita o zustand, mas ele exigiria dependência nova.
   - No servidor e na hidratação, o pedido é vazio (`obterServidor`); logo depois entra o do `localStorage`, sem erro de hidratação.
   - Toda gravação relê o `localStorage` antes, para não apagar o que outra aba gravou. O evento `storage` atualiza as outras abas.
   - Se o `localStorage` falhar (modo privado, cota cheia), o pedido fica em memória e sobrevive à navegação interna (`next/link`). Aparece o aviso "O pedido não será salvo se você fechar a página." (spec §12).
2. **"+ Adicionar" nos cartões sem eixos.** Continua levando a `/p/<id>#grade` (spec §8.3), onde o lojista escolhe a quantidade. O cartão segue Server Component; só o selo é cliente.
3. **O link provisório "Falar no WhatsApp →" sai da `SecaoGrade`.** A seção passa a ter só a grade. O WhatsApp da loja continua no rodapé e é o destino do envio em `/pedido`.
4. **Reconciliação** (spec §8.7):
   - o `AvisoPedido`, componente cliente no layout entre o cabeçalho e o `<main>`, roda a cada carregamento de página, **só se o pedido tiver itens** (quem não tem pedido não baixa nada);
   - usa `carregarIndice()` (um download por página, o mesmo da busca e de `/pedido`), grava o pedido corrigido e mostra uma faixa `role="status"` com "Ver pedido" e "Fechar";
   - se o `catalogo.json` falhar, não avisa nada e tenta de novo na próxima página;
   - as células que saíram aparecem como **contagem** ("Coleira Y: 2 variações saíram do catálogo."), porque o rótulo de um valor removido já não está no índice.
5. **CNPJ numérico e alfanumérico.** Desde julho de 2026 a Receita emite CNPJ com letras nas 12 primeiras posições (ex.: `12.ABC.345/01DE-35`).
   - O mesmo cálculo de dígitos verificadores valida os dois formatos (o valor do caractere é o código ASCII − 48).
   - Minúsculas viram maiúsculas e a pontuação é opcional; a mensagem sempre mostra `XX.XXX.XXX/XXXX-XX`.

Aprovadas com o João na apresentação do design, seguindo o spec:

6. **O que fica no `localStorage`** (chave `ra-pedido-v1`):
   ```json
   { "versao": 1,
     "itens": [{ "produtoId": "coleira-dupla-de-polipropileno", "nome": "Coleira Dupla de Polipropileno",
                 "quantidades": { "n-05|preto": 10, "n-05|vermelho": 5 } }],
     "lojista": { "loja": "", "cnpj": "", "cidade": "", "uf": "", "comprador": "", "observacoes": "" } }
   ```
   - Só entram células com quantidade de 1 a 9999.
   - O `nome` é uma cópia usada só no aviso de remoção. Rótulos, refs, foto e a ordem dos eixos vêm do `catalogo.json`.
   - Os itens ficam na ordem de inclusão; atualizar mantém o lugar e zerar tira o item.
   - A leitura é tolerante: JSON inválido ou de outra versão vira pedido vazio, e item ou quantidade inválidos são descartados.
7. **Grade** (spec §8.5):
   - o rascunho começa vazio (`null`): enquanto o lojista não edita, a grade mostra o item salvo. Assim "iniciar a partir do pedido" funciona mesmo depois da hidratação;
   - o botão principal mostra:
     - "Adicionar ao pedido" (desabilitado com total 0) ou "Adicionar ao pedido (35 un.)";
     - "Atualizar pedido" (desabilitado sem mudança);
     - "Remover do pedido" com total 0;
   - depois de gravar, aparece "Adicionado ✓ · Ver pedido" (adicionar ou atualizar) ou "Removido do pedido · Ver pedido";
   - uma barra fixa no rodapé da seção (`sticky bottom-0`) mostra "Total desta grade: 35 un." em `aria-live`, como na referência `grade-hibrida.png`;
   - "Limpar" aparece em toda forma com eixos, desabilitado com total 0 e com confirmação. Zera só a grade, não o pedido;
   - "Preencher linha" existe só na planilha: usa a última célula focada e fica desabilitado até alguma ser focada.
8. **Planilha** (≥ 900 px):
   - `<table>` com campos `type="text"` e `inputMode="numeric"`. O rótulo acessível é "Nº 05, Preto", o mesmo da sanfona;
   - a célula indisponível é um `<td>` hachurado, sem campo, com "indisponível" só para leitor de tela; por isso fica fora do Tab;
   - teclado:
     - Tab segue a ordem do DOM (linha a linha);
     - as setas movem o foco, pulando indisponíveis e parando na borda;
     - Enter desce;
     - Delete e Backspace zeram;
     - ao focar (inclusive por clique) o texto é selecionado, então digitar substitui;
   - a célula vazia mostra "–", e há totais por linha, por coluna e geral;
   - a planilha rola na horizontal sempre que não couber, com a primeira coluna fixa (o spec fala em "mais de 10 colunas").
9. **Sanfona** (< 900 px):
   - uma faixa por valor secundário, com uma aberta por vez;
   - até o lojista tocar numa faixa ou mexer dentro dela, fica aberta a primeira com itens (ou a primeira de todas); depois disso, a escolha não muda sozinha;
   - o botão da faixa tem `aria-label` "Preto, 20 un." ou "Preto, sem itens".
10. **Troca de layout:** `useMidia('(min-width: 900px)')`, sobre `useSyncExternalStore`.
    - No HTML estático e na hidratação, a grade é a sanfona.
    - O rascunho fica no `GradePedido`, então sobrevive à troca.
    - Renderizar os dois layouts e esconder um por CSS foi descartado: duplicaria cerca de 400 controles e os rótulos nos testes.
11. **`?ref=` na grade:** segue o padrão de `TabelaMedidasComRef` (`Suspense` com a grade sem destaque como fallback).
    - Destaca com `caramelo-claro` e `aria-current="true"` a linha da planilha, o valor da lista de um eixo e a linha dentro de cada faixa.
    - **Não rola a página:** a tabela de medidas já rola, e toda ref de variação gera essa tabela.
12. **Página `/pedido`:**
    - estática, com título "Pedido", `robots: { index: false }` e fora do sitemap (que continua com 19 URLs);
    - estados:
      - "Carregando o pedido…" antes da hidratação e enquanto o catálogo chega;
      - "Seu pedido está vazio.", com "Montar pedido →" para a primeira linha;
      - erro do catálogo, com "Tentar de novo";
    - a partir de `lg`, duas colunas (produtos e dados da loja); abaixo disso, empilhadas;
    - cada item tem:
      - foto;
      - "REF. 1690", quando há ref geral;
      - nome, sem link (evita um alvo de toque pequeno);
      - linhas no formato da mensagem e subtotal;
      - "Editar grade" e "Remover", este com confirmação;
    - o formulário grava a cada mudança. Valida ao enviar ou copiar e foca o primeiro campo com erro; depois da primeira tentativa, valida enquanto o lojista digita.
13. **Envio** (spec §8.7):
    - tudo o que abre a aba roda dentro do clique, sem `await` antes: `window.open(link, '_blank', 'noopener')`;
    - o limite `LIMITE_MENSAGEM_WHATSAPP = 3000` conta o texto **sem** codificar e fica em `src/lib/pedido/whatsapp.ts`;
    - acima do limite:
      - o `navigator.clipboard.writeText` começa no clique e abre `https://wa.me/<n>` sem texto;
      - o diálogo pede "cole a mensagem na conversa";
      - se a cópia falhar, a mensagem aparece num `<textarea>` só de leitura;
    - o diálogo "Conseguiu enviar?" tem "Sim, limpar pedido", "Não, manter" e o link "abra a conversa por aqui", para bloqueador de pop-up ou aparelho sem app;
    - "Copiar pedido" valida, copia a mesma mensagem e mostra "Pedido copiado." ou o `<textarea>`.
14. **Mensagem:** segue exatamente o formato do spec §8.7.
    - "Subtotal" só em produto com eixos.
    - "(Ref. …)" da variação só quando o valor tem ref.
    - Data e hora locais do navegador.
    - CNPJ e "Obs." só quando preenchidos.
15. **Cabeçalho e cartão:**
    - `BotaoPedido`:
      - link para `/pedido` com ícone de prancheta; o texto "Pedido" aparece a partir de `sm`;
      - o número de **produtos** vai num selo `caramelo-acao`, só quando é maior que 0;
      - o nome acessível é "Pedido, 3 produtos" ou "Pedido, vazio", com `aria-current="page"` em `/pedido`;
    - `SeloNoPedido`: "No pedido · 35 un." em mono, `caramelo-acao` sobre `caramelo-claro` (contraste de 4,77:1), logo acima do botão do cartão.

## Global Constraints

- **Node ≥ 22** (`.nvmrc` = `22`). Versões fixas e exatas: Next 16.3.8, React 19.3.0, TypeScript **6.0.3 (nunca o 7)**, Tailwind 4.3.3 e Vitest 5.0.3, além das demais do `package.json`. **Esta fase não instala nenhuma dependência:** nem zustand, nem `@testing-library/user-event`. Qualquer exceção precisa da aprovação do João.
- **Site 100% estático** (`output: 'export'`). Nada de rota de API, Server Action ou leitura de cookie: o pedido vive só no navegador.
- **O Next 16 tem APIs que mudaram.** Antes de usar uma API do Next que não aparece no código das fases 1 e 2, leia o guia correspondente em `node_modules/next/dist/docs/`, por exemplo:
  - `01-app/03-api-reference/04-functions/use-search-params.md` (o `Suspense` da Tarefa 10);
  - `01-app/03-api-reference/04-functions/generate-metadata.md`, seção `robots` (a Tarefa 12).
- **Nenhum preço** em nenhum lugar: código, mensagem, `localStorage` ou textos (spec §2).
- **Termos de domínio em português** no código: `produto`, `linha`, `categoria`, `grade`, `pedido`, `eixo principal` / `eixo secundário`, `lojista`.
- **Todo texto visível em português do Brasil.**
- **Cores só pelos tokens** de `src/app/globals.css` (spec §7.1, mais `caramelo-luz` e `papel`), além de branco. A nova utilidade `hachura` usa `--color-borda`.
- **Cantos retos:** nenhum `rounded-*`, exceto nos marcadores circulares dos pontos de anatomia.
- **Acessibilidade WCAG AA:**
  - contraste AA;
  - alvos de toque com pelo menos 44 px no celular (`min-h-11`, `size-11`). A planilha só existe a partir de 900 px;
  - foco visível;
  - texto branco pequeno só sobre `caramelo-acao` ou `marinho`;
  - totais da grade em `aria-live="polite"` (spec §7.5).
- **Nunca inventar dado de produto.** Esta fase não altera `content/`.
- **Imports:**
  - em `src/lib` e `scripts`, só relativos;
  - `@/` só em `src/app` e `src/componentes`;
  - um componente importa um irmão da mesma pasta com `./`.
- **Client Components** (`'use client'`) importam de `lib/conteudo` **só tipos** (`import type`). Isso vale também para os módulos de `lib/grade` e `lib/pedido` que eles usam: `ProdutoIndice`, `Grade` e companhia entram só como tipo, para não levar zod nem `node:fs` ao navegador.
- **`useSearchParams` só dentro de `<Suspense>`.** É exigência da exportação estática; sem isso, o `next build` falha.
- **`<dialog>`:**
  - nada de `flex`, `grid` ou `block` no próprio elemento: é o `display: none` do navegador que o esconde fechado, então o layout vai num `div` interno;
  - o `m-auto` é necessário, porque o preflight do Tailwind zera a margem que centraliza o diálogo.
- **Testes de componente** começam com `// @vitest-environment jsdom` na primeira linha. Teste que mexe no pedido limpa a store no `beforeEach`: `localStorage.clear(); armazemPedido.esquecer();`.
- **O jsdom 30 não tem:**
  - `showModal()` (o stub já está em `vitest.setup.ts`);
  - `matchMedia` (o stub entra na Tarefa 6);
  - `navigator.clipboard` (cada teste define o seu);
  - `window.open` (use `vi.spyOn`).

  Sem `user-event`, use `fireEvent`; a digitação de verdade fica no e2e.
- **E2E: armadilhas conhecidas.**
  - `page.mouse.click` com coordenadas fora da tela: use `scrollIntoViewIfNeeded()` antes.
  - Interações antes da hidratação da página estática se perdem. Use `expect(...).toPass()` (o `preencherAteValer` da Tarefa 13) ou espere um sinal de hidratação: "Pedido, N produtos" no cabeçalho, ou a planilha, que só aparece depois de hidratar.
  - O anunciador de rotas do Next também tem `role="alert"`: filtre pelo texto.
  - Um servidor antigo na porta 4173 (de outra sessão) é **reaproveitado** pelo Playwright (`reuseExistingServer`), que então testa o build velho. Antes do `npm run test:e2e`, rode `curl -s -o /dev/null -w '%{http_code}\n' http://localhost:4173/`. Deve sair `000`; se sair `200`, ache o processo com `netstat -ano | grep ':4173'` e encerre com `taskkill //PID <pid> //F`.
- **Checagem de tipos:** rode `npm run typecheck` sem `| head` nem outro pipe, ou o código de saída se perde.
- **Windows com Git Bash:** os comandos do plano são POSIX.
- **Commits:** mensagens em português no formato `tipo: descrição`, terminando com as linhas de atribuição que a **sessão de execução** receber. Não copie as desta sessão de planejamento.

## Review Focus

1. **Célula indisponível.** Não tem campo; fica fora do Tab; as setas pulam por cima; "Preencher linha" não a preenche; nunca é gravada. Na sanfona, aparece com o texto "indisponível" e sem controles. Testes: Tarefa 1 (`moverNaPlanilha`, `preencherLinha`), Tarefa 7 (`PlanilhaGrade`) e Tarefa 8 (`SanfonaGrade`).
2. **Quantidade nos limites (0 e 9999).**
   - Colar "1.000" grava 1000. Por isso não há `maxLength`, que cortaria para "1.00".
   - "-5" vira 5 e "123456" vira 9999.
   - "−" fica desabilitado em 0 e "+" em 9999.
   - Uma célula com 0 nunca vai para o pedido.

   Testes: Tarefa 1 (`lerQuantidade`), Tarefa 3 (`salvarItem`, `lerPedidoSalvo`) e Tarefa 6 (`ControleQuantidade`).
3. **Produto removido do catálogo com pedido salvo.**
   - Produto inexistente, inativo ou com a grade mudada de forma sai do pedido.
   - Célula inválida sai sozinha.
   - A faixa explica o que saiu, e o contador, o selo, a grade e `/pedido` ficam coerentes depois disso.

   Testes: Tarefa 4 (`reconciliar`), Tarefa 9 (`GradePedido` ignora células velhas), Tarefa 11 (`AvisoPedido`) e Tarefa 13 (e2e).
4. **`localStorage` indisponível ou corrompido.**
   - Cobre: `getItem` que lança (modo privado), `setItem` que lança (cota), JSON inválido, versão 2, quantidade em texto e duas abas gravando.
   - Em todos os casos, o site funciona, o pedido segue em memória, o aviso aparece e nada some sem motivo.

   Testes: Tarefa 3 (`lerPedidoSalvo` e `criarArmazemPedido`) e Tarefa 9 (`GradePedido` sem `localStorage`).
5. **Troca de layout com valores digitados e ainda não adicionados.** Nada se perde; a sanfona abre a faixa que tem itens; a faixa em que o lojista mexeu não fecha sozinha quando o total dela volta a zero. Testes: Tarefa 8 (`SanfonaGrade`), Tarefa 9 (`GradePedido`) e Tarefa 13 (e2e).

Outros casos com teste próprio: mensagem acima de 3.000 caracteres e cópia que falha (Tarefa 12); `?ref=` inexistente ou com caracteres estranhos (Tarefa 10); CNPJ alfanumérico em minúsculas (Tarefas 2 e 12).

---

## Estrutura de arquivos desta fase

```
src/
  app/
    pedido/page.tsx                          página /pedido (estática, noindex)
    layout.tsx                               (alterado: AvisoPedido entre o cabeçalho e o <main>)
    p/[id]/page.tsx                          (alterado: SecaoGrade sem o WhatsApp)
    globals.css                              (alterado: utilidade hachura)
  componentes/
    comum/DialogoConfirmacao.tsx             confirmação num <dialog> (grade e pedido)
    comum/teste-janela.ts                    só para testes: largura da janela no jsdom
    grade/useMidia.ts                        media query com useSyncExternalStore
    grade/selecionar.ts                      "digitar substitui o valor"
    grade/ControleQuantidade.tsx             − campo +
    grade/PlanilhaGrade.tsx                  dois eixos, ≥ 900 px
    grade/SanfonaGrade.tsx                   dois eixos, < 900 px
    grade/ListaUmEixo.tsx                    um eixo
    grade/BarraGrade.tsx                     total, botão principal e aviso
    grade/GradePedido.tsx                    estado da grade, escolha da forma, Limpar e Preencher linha
    grade/GradePedidoComRef.tsx              ?ref= dentro do <Suspense>
    pedido/usePedido.ts                      hooks da store
    pedido/BotaoPedido.tsx                   botão "Pedido" do cabeçalho
    pedido/SeloNoPedido.tsx                  selo "No pedido · N un." do cartão
    pedido/AvisoPedido.tsx                   reconciliação e faixa "Atualizamos seu pedido"
    pedido/PaginaPedido.tsx                  página do pedido (lista, totais e estados)
    pedido/ItemDoPedido.tsx                  um produto do pedido
    pedido/FormularioLojista.tsx             campos do lojista
    pedido/EnvioPedido.tsx                   envio, cópia e diálogos
    pedido/copiarTexto.ts                    área de transferência
    produto/SecaoGrade.tsx                   (reescrito: a grade de pedido)
    layout/Cabecalho.tsx                     (alterado: BotaoPedido)
    vitrine/CartaoProduto.tsx                (alterado: SeloNoPedido)
  lib/
    grade/visao.ts, quantidades.ts, navegacao.ts
    pedido/cnpj.ts, lojista.ts, pedido.ts, armazem.ts, reconciliar.ts, resumo.ts, mensagem.ts, whatsapp.ts
vitest.setup.ts                              (alterado: matchMedia falso)
e2e/apoio-pedido.ts, pedido.spec.ts          (+ produto.spec.ts e celular.spec.ts alterados)
```

## Notas para as próximas fases

- **Fase 4:**
  - os PDFs não usam o pedido;
  - `visaoDaGrade` (`src/lib/grade/visao.ts`) já devolve rótulos, medidas, refs e o hex das cores na ordem da grade, e pode servir à tabela da grade no PDF.
- **Fase 5:**
  - **o layout raiz põe o cabeçalho da vitrine e o `AvisoPedido` em toda rota.** O painel precisa de um layout próprio (por exemplo, um grupo de rotas) sem eles, além do `robots: { index: false }` já previsto;
  - remover um valor de eixo ou marcar uma combinação como indisponível no painel tira essas células dos pedidos em andamento, com o aviso da reconciliação. O texto de ajuda do montador de grade pode avisar isso;
  - se o formato do pedido mudar, troque para `ra-pedido-v2` e escreva a migração em `lerPedidoSalvo`. Hoje, qualquer outra versão vira pedido vazio.
- **Fase 6:**
  - **validar o `LIMITE_MENSAGEM_WHATSAPP` (3.000) em aparelhos reais**: Android e iOS, app e WhatsApp Web. Ajuste só a constante em `src/lib/pedido/whatsapp.ts`;
  - `navigator.clipboard` exige HTTPS. O `pages.dev` atende; um domínio próprio também precisa de HTTPS.
- **Pendências de negócio (spec §17):**
  - nenhuma bloqueia esta fase;
  - o envio usa o WhatsApp de `config.loja.whatsapp` (`554935552636`) até a loja confirmar que o número fixo recebe mensagens.

---

### Task 1: Lógica da grade (visão, quantidades e navegação da planilha)

**Files:**
- Create: `src/lib/grade/visao.ts`
- Test: `src/lib/grade/visao.test.ts`
- Create: `src/lib/grade/quantidades.ts`
- Test: `src/lib/grade/quantidades.test.ts`
- Create: `src/lib/grade/navegacao.ts`
- Test: `src/lib/grade/navegacao.test.ts`

**Interfaces:**
- Consumes: `chaveCelula` e `chavesValidas` (`src/lib/grade/celulas.ts`); `rotuloValor` (`src/lib/grade/resumo.ts`); `conteudoExemplo`, `produtoExemplo` e `gradeTamanhoCor` (`src/lib/conteudo/exemplo.ts`).
- Produces:
  - `type FormaGrade = 'sem-eixos' | 'um-eixo' | 'dois-eixos'`;
  - `type ValorVisao = { id: string; rotulo: string; medida: string | null; ref: string | null; hex: string | null }`;
  - `type EixoVisao = { nome: string; tipo: 'texto' | 'cor'; valores: ValorVisao[] }`;
  - `type VisaoGrade = { produtoId: string; nome: string; forma: FormaGrade; principal: EixoVisao | null; secundario: EixoVisao | null; celulas: string[] }`;
  - `formaDaGrade(grade: Grade): FormaGrade` e `visaoDaGrade(produto: Produto, cores: readonly Cor[]): VisaoGrade`;
  - `type Quantidades = Readonly<Record<string, number>>` e `QUANTIDADE_MAXIMA = 9999`;
  - `lerQuantidade(texto: string): number`;
  - `definirQuantidade(q: Quantidades, chave: string, n: number): Quantidades`;
  - `totalDe(q: Quantidades): number`;
  - `totalDaLinha(visao: VisaoGrade, q: Quantidades, principalId: string): number` e `totalDaColuna(visao: VisaoGrade, q: Quantidades, secundarioId: string): number`;
  - `preencherLinha(visao: VisaoGrade, q: Quantidades, principalId: string, n: number): Quantidades`;
  - `apenasValidas(q: Quantidades, celulas: readonly string[]): Quantidades`;
  - `mesmasQuantidades(a: Quantidades, b: Quantidades): boolean`;
  - `type Direcao = 'cima' | 'baixo' | 'esquerda' | 'direita'` e `moverNaPlanilha(visao: VisaoGrade, chave: string, direcao: Direcao): string | null`.

**Regras:**
- `VisaoGrade` só tem dados simples: é o que a `SecaoGrade` (Server Component) passa para a grade (cliente).
- `Quantidades` só guarda células com quantidade maior que 0. Uma célula zerada sai do objeto.
- `lerQuantidade` ignora o que não é dígito e limita a 9999 ("1.000" → 1000, "-5" → 5, "123456" → 9999).
- As setas pulam as células indisponíveis e param na borda da matriz (Decisão 8).

- [ ] **Step 1: Escrever os testes (falhando)**

`src/lib/grade/visao.test.ts`:
```ts
import { describe, expect, it } from 'vitest';
import { conteudoExemplo, gradeTamanhoCor, produtoExemplo } from '../conteudo/exemplo';
import { formaDaGrade, visaoDaGrade } from './visao';

const { cores } = conteudoExemplo();

describe('visaoDaGrade', () => {
  it('dois eixos: rótulos, medidas, refs, hex das cores e só as células disponíveis', () => {
    const visao = visaoDaGrade(produtoExemplo({ grade: gradeTamanhoCor() }), cores);
    expect(visao.produtoId).toBe('coleira-teste');
    expect(visao.nome).toBe('Coleira Teste');
    expect(visao.forma).toBe('dois-eixos');
    expect(visao.principal).toEqual({
      nome: 'Tamanho',
      tipo: 'texto',
      valores: [
        { id: 'n-02', rotulo: 'Nº 02', medida: '1,5 × 33 cm', ref: '1593', hex: null },
        { id: 'n-03', rotulo: 'Nº 03', medida: '1,5 × 36 cm', ref: '1594', hex: null },
        { id: 'n-04', rotulo: 'Nº 04', medida: '2 × 40 cm', ref: '1595', hex: null },
      ],
    });
    expect(visao.secundario).toEqual({
      nome: 'Cor',
      tipo: 'cor',
      valores: [
        { id: 'preto', rotulo: 'Preto', medida: null, ref: null, hex: '#1B1B1B' },
        { id: 'azul', rotulo: 'Azul', medida: null, ref: null, hex: '#1447C4' },
      ],
    });
    expect(visao.celulas).toEqual(['n-02|preto', 'n-03|preto', 'n-03|azul', 'n-04|preto', 'n-04|azul']);
  });

  it('um eixo e sem eixos', () => {
    const umEixo = gradeTamanhoCor();
    umEixo.secundario = null;
    umEixo.indisponiveis = [];
    const visao = visaoDaGrade(produtoExemplo({ grade: umEixo }), cores);
    expect(visao.forma).toBe('um-eixo');
    expect(visao.secundario).toBeNull();
    expect(visao.celulas).toEqual(['n-02', 'n-03', 'n-04']);

    const semEixos = visaoDaGrade(produtoExemplo(), cores);
    expect(semEixos.forma).toBe('sem-eixos');
    expect(semEixos.principal).toBeNull();
    expect(semEixos.celulas).toEqual(['_']);
  });

  it('cor que não está na paleta fica sem hex e com o id como rótulo', () => {
    const grade = gradeTamanhoCor();
    grade.secundario = { nome: 'Cor', tipo: 'cor', valores: [{ id: 'laranja' }] };
    grade.indisponiveis = [];
    expect(visaoDaGrade(produtoExemplo({ grade }), cores).secundario?.valores).toEqual([
      { id: 'laranja', rotulo: 'laranja', medida: null, ref: null, hex: null },
    ]);
  });
});

describe('formaDaGrade', () => {
  it('depende só dos eixos preenchidos', () => {
    expect(formaDaGrade({ principal: null, secundario: null, indisponiveis: [] })).toBe('sem-eixos');
    expect(formaDaGrade(gradeTamanhoCor())).toBe('dois-eixos');
  });
});
```

`src/lib/grade/quantidades.test.ts`:
```ts
import { describe, expect, it } from 'vitest';
import { conteudoExemplo, gradeTamanhoCor, produtoExemplo } from '../conteudo/exemplo';
import {
  apenasValidas,
  definirQuantidade,
  lerQuantidade,
  mesmasQuantidades,
  preencherLinha,
  totalDaColuna,
  totalDaLinha,
  totalDe,
} from './quantidades';
import { visaoDaGrade } from './visao';

const visao = visaoDaGrade(produtoExemplo({ grade: gradeTamanhoCor() }), conteudoExemplo().cores);

describe('lerQuantidade', () => {
  it('aceita só dígitos, sem zeros à esquerda, de 0 a 9999', () => {
    expect(lerQuantidade('')).toBe(0);
    expect(lerQuantidade('12')).toBe(12);
    expect(lerQuantidade('007')).toBe(7);
    expect(lerQuantidade('1.000')).toBe(1000);
    expect(lerQuantidade('-5')).toBe(5);
    expect(lerQuantidade('12a3')).toBe(123);
    expect(lerQuantidade('abc')).toBe(0);
    expect(lerQuantidade('9999')).toBe(9999);
    expect(lerQuantidade('10000')).toBe(9999);
    expect(lerQuantidade('99999999999999999999999')).toBe(9999);
  });
});

describe('definirQuantidade', () => {
  it('grava, limita a 9999 e tira a célula quando zera, sem alterar o original', () => {
    const vazio = {};
    const um = definirQuantidade(vazio, 'n-03|azul', 10);
    expect(um).toEqual({ 'n-03|azul': 10 });
    expect(vazio).toEqual({});
    expect(definirQuantidade(um, 'n-03|azul', 12000)).toEqual({ 'n-03|azul': 9999 });
    expect(definirQuantidade(um, 'n-03|azul', 0)).toEqual({});
    expect(definirQuantidade(um, 'n-03|azul', -3)).toEqual({});
  });
});

describe('totais', () => {
  const q = { 'n-02|preto': 3, 'n-03|preto': 10, 'n-03|azul': 6, 'n-04|azul': 1 };

  it('soma a grade, cada linha (valor principal) e cada coluna (valor secundário)', () => {
    expect(totalDe(q)).toBe(20);
    expect(totalDe({})).toBe(0);
    expect(totalDaLinha(visao, q, 'n-03')).toBe(16);
    expect(totalDaLinha(visao, q, 'n-02')).toBe(3);
    expect(totalDaColuna(visao, q, 'preto')).toBe(13);
    expect(totalDaColuna(visao, q, 'azul')).toBe(7);
  });
});

describe('preencherLinha', () => {
  it('copia a quantidade para as células disponíveis da linha e pula as indisponíveis', () => {
    expect(preencherLinha(visao, {}, 'n-02', 5)).toEqual({ 'n-02|preto': 5 });
    expect(preencherLinha(visao, { 'n-04|azul': 1 }, 'n-03', 7)).toEqual({ 'n-03|preto': 7, 'n-03|azul': 7, 'n-04|azul': 1 });
  });

  it('com 0, limpa a linha', () => {
    expect(preencherLinha(visao, { 'n-03|preto': 2, 'n-03|azul': 4, 'n-04|preto': 1 }, 'n-03', 0)).toEqual({ 'n-04|preto': 1 });
  });
});

describe('apenasValidas', () => {
  it('descarta células que a grade não tem mais', () => {
    expect(apenasValidas({ 'n-02|preto': 1, 'n-02|azul': 2, 'n-09|preto': 3 }, visao.celulas)).toEqual({ 'n-02|preto': 1 });
  });
});

describe('mesmasQuantidades', () => {
  it('compara célula a célula, sem depender da ordem', () => {
    expect(mesmasQuantidades({ a: 1, b: 2 }, { b: 2, a: 1 })).toBe(true);
    expect(mesmasQuantidades({ a: 1 }, { a: 2 })).toBe(false);
    expect(mesmasQuantidades({ a: 1 }, { a: 1, b: 2 })).toBe(false);
    expect(mesmasQuantidades({}, {})).toBe(true);
  });
});
```

`src/lib/grade/navegacao.test.ts`:
```ts
import { describe, expect, it } from 'vitest';
import { conteudoExemplo, gradeTamanhoCor, produtoExemplo } from '../conteudo/exemplo';
import { moverNaPlanilha } from './navegacao';
import { visaoDaGrade } from './visao';

const { cores } = conteudoExemplo();
const pequena = visaoDaGrade(produtoExemplo({ grade: gradeTamanhoCor() }), cores);

// a | x  y  z
// b | x  ▨  z     (b|y indisponível)
// c | x  y  z
const tresPorTres = visaoDaGrade(
  produtoExemplo({
    grade: {
      principal: { nome: 'Tamanho', tipo: 'texto', valores: [{ id: 'a', rotulo: 'A' }, { id: 'b', rotulo: 'B' }, { id: 'c', rotulo: 'C' }] },
      secundario: { nome: 'Modelo', tipo: 'texto', valores: [{ id: 'x', rotulo: 'X' }, { id: 'y', rotulo: 'Y' }, { id: 'z', rotulo: 'Z' }] },
      indisponiveis: ['b|y'],
    },
  }),
  cores,
);

describe('moverNaPlanilha', () => {
  it('anda uma célula em cada direção', () => {
    expect(moverNaPlanilha(pequena, 'n-03|preto', 'direita')).toBe('n-03|azul');
    expect(moverNaPlanilha(pequena, 'n-03|azul', 'esquerda')).toBe('n-03|preto');
    expect(moverNaPlanilha(pequena, 'n-03|preto', 'baixo')).toBe('n-04|preto');
    expect(moverNaPlanilha(pequena, 'n-03|preto', 'cima')).toBe('n-02|preto');
  });

  it('pula células indisponíveis', () => {
    expect(moverNaPlanilha(tresPorTres, 'a|y', 'baixo')).toBe('c|y');
    expect(moverNaPlanilha(tresPorTres, 'c|y', 'cima')).toBe('a|y');
    expect(moverNaPlanilha(tresPorTres, 'b|x', 'direita')).toBe('b|z');
    expect(moverNaPlanilha(tresPorTres, 'b|z', 'esquerda')).toBe('b|x');
  });

  it('para na borda, mesmo quando só há células indisponíveis até ela', () => {
    expect(moverNaPlanilha(pequena, 'n-02|preto', 'direita')).toBeNull();
    expect(moverNaPlanilha(pequena, 'n-03|azul', 'cima')).toBeNull();
    expect(moverNaPlanilha(pequena, 'n-04|preto', 'baixo')).toBeNull();
    expect(moverNaPlanilha(pequena, 'n-02|preto', 'esquerda')).toBeNull();
  });

  it('ignora chave que não está na grade', () => {
    expect(moverNaPlanilha(pequena, 'n-09|preto', 'baixo')).toBeNull();
  });
});
```

- [ ] **Step 2: Rodar e ver falhar**

Run: `npm test -- src/lib/grade/visao src/lib/grade/quantidades src/lib/grade/navegacao`
Expected: FAIL nos três arquivos, porque os módulos ainda não existem (`Failed to resolve import "./visao"`, `"./quantidades"` e `"./navegacao"`).

- [ ] **Step 3: Implementar a visão da grade**

`src/lib/grade/visao.ts`:
```ts
import type { Cor, Eixo, Grade, Produto } from '../conteudo/esquemas';
import { chavesValidas } from './celulas';
import { rotuloValor } from './resumo';

export type FormaGrade = 'sem-eixos' | 'um-eixo' | 'dois-eixos';
export type ValorVisao = { id: string; rotulo: string; medida: string | null; ref: string | null; hex: string | null };
export type EixoVisao = { nome: string; tipo: Eixo['tipo']; valores: ValorVisao[] };

/** O que a grade de pedido precisa saber do produto, em dados simples (vai do servidor para o cliente). */
export type VisaoGrade = {
  produtoId: string;
  nome: string;
  forma: FormaGrade;
  principal: EixoVisao | null;
  secundario: EixoVisao | null;
  celulas: string[];
};

export function formaDaGrade(grade: Grade): FormaGrade {
  if (!grade.principal) return 'sem-eixos';
  return grade.secundario ? 'dois-eixos' : 'um-eixo';
}

function eixoVisao(eixo: Eixo | null, cores: readonly Cor[]): EixoVisao | null {
  if (!eixo) return null;
  return {
    nome: eixo.nome,
    tipo: eixo.tipo,
    valores: eixo.valores.map((v) => ({
      id: v.id,
      rotulo: rotuloValor(eixo, v, cores),
      medida: v.medida ?? null,
      ref: v.ref ?? null,
      hex: eixo.tipo === 'cor' ? (cores.find((c) => c.id === v.id)?.hex ?? null) : null,
    })),
  };
}

/** Grade de pedido (spec §8.5): forma, eixos com rótulos e as células que o lojista pode preencher. */
export function visaoDaGrade(produto: Produto, cores: readonly Cor[]): VisaoGrade {
  return {
    produtoId: produto.id,
    nome: produto.nome,
    forma: formaDaGrade(produto.grade),
    principal: eixoVisao(produto.grade.principal, cores),
    secundario: eixoVisao(produto.grade.secundario, cores),
    celulas: chavesValidas(produto.grade),
  };
}
```

- [ ] **Step 4: Implementar as quantidades e a navegação**

`src/lib/grade/quantidades.ts`:
```ts
import { chaveCelula } from './celulas';
import type { VisaoGrade } from './visao';

/** Quantidade por chave de célula; só entram células com quantidade maior que 0. */
export type Quantidades = Readonly<Record<string, number>>;

/** Spec §6.3: inteiros de 0 a 9999 por célula. */
export const QUANTIDADE_MAXIMA = 9999;

function limitar(n: number): number {
  return Math.max(0, Math.min(QUANTIDADE_MAXIMA, Math.trunc(n)));
}

/** Texto digitado ou colado → quantidade: ignora o que não é dígito ("1.000" → 1000) e limita a 9999. */
export function lerQuantidade(texto: string): number {
  const digitos = texto.replace(/\D/g, '');
  return digitos ? limitar(Number(digitos)) : 0;
}

export function definirQuantidade(q: Quantidades, chave: string, n: number): Quantidades {
  const proximas: Record<string, number> = { ...q };
  const valor = limitar(n);
  if (valor > 0) proximas[chave] = valor;
  else delete proximas[chave];
  return proximas;
}

export function totalDe(q: Quantidades): number {
  return Object.values(q).reduce((soma, n) => soma + n, 0);
}

/** Total de uma linha da matriz (um valor principal), em todas as colunas. */
export function totalDaLinha(visao: VisaoGrade, q: Quantidades, principalId: string): number {
  if (!visao.secundario) return q[chaveCelula(principalId, null)] ?? 0;
  return visao.secundario.valores.reduce((soma, s) => soma + (q[chaveCelula(principalId, s.id)] ?? 0), 0);
}

/** Total de uma coluna da matriz (um valor secundário), em todas as linhas. */
export function totalDaColuna(visao: VisaoGrade, q: Quantidades, secundarioId: string): number {
  return (visao.principal?.valores ?? []).reduce((soma, p) => soma + (q[chaveCelula(p.id, secundarioId)] ?? 0), 0);
}

/** "Preencher linha" (spec §8.5): a mesma quantidade em todas as células disponíveis da linha. */
export function preencherLinha(visao: VisaoGrade, q: Quantidades, principalId: string, n: number): Quantidades {
  const validas = new Set(visao.celulas);
  let proximas = q;
  for (const s of visao.secundario?.valores ?? []) {
    const chave = chaveCelula(principalId, s.id);
    if (validas.has(chave)) proximas = definirQuantidade(proximas, chave, n);
  }
  return proximas;
}

export function apenasValidas(q: Quantidades, celulas: readonly string[]): Quantidades {
  const validas = new Set(celulas);
  return Object.fromEntries(Object.entries(q).filter(([chave]) => validas.has(chave)));
}

export function mesmasQuantidades(a: Quantidades, b: Quantidades): boolean {
  const chaves = Object.keys(a);
  return chaves.length === Object.keys(b).length && chaves.every((chave) => a[chave] === b[chave]);
}
```

`src/lib/grade/navegacao.ts`:
```ts
import { chaveCelula } from './celulas';
import type { VisaoGrade } from './visao';

export type Direcao = 'cima' | 'baixo' | 'esquerda' | 'direita';

const PASSOS: Record<Direcao, readonly [number, number]> = {
  cima: [-1, 0],
  baixo: [1, 0],
  esquerda: [0, -1],
  direita: [0, 1],
};

/**
 * Teclado da planilha (spec §8.5): a próxima célula disponível na direção, pulando as indisponíveis.
 * Devolve null na borda da matriz (ou se a chave não for de uma célula da grade).
 */
export function moverNaPlanilha(visao: VisaoGrade, chave: string, direcao: Direcao): string | null {
  const linhas = visao.principal?.valores ?? [];
  const colunas = visao.secundario?.valores ?? [];
  const [principalId, secundarioId] = chave.split('|');
  let linha = linhas.findIndex((v) => v.id === principalId);
  let coluna = colunas.findIndex((v) => v.id === secundarioId);
  if (linha < 0 || coluna < 0) return null;
  const validas = new Set(visao.celulas);
  const [passoLinha, passoColuna] = PASSOS[direcao];
  for (;;) {
    linha += passoLinha;
    coluna += passoColuna;
    if (linha < 0 || linha >= linhas.length || coluna < 0 || coluna >= colunas.length) return null;
    const proxima = chaveCelula(linhas[linha].id, colunas[coluna].id);
    if (validas.has(proxima)) return proxima;
  }
}
```

- [ ] **Step 5: Rodar os testes e a checagem de tipos**

Run: `npm test && npm run typecheck`
Expected: 213 testes passando (198 das fases 1 e 2 + 15 novos), sem erros de tipo.

- [ ] **Step 6: Commit**

```bash
git add src/lib/grade/
git commit -m "feat: visão, quantidades e navegação da grade de pedido"
```

---

### Task 2: CNPJ e dados do lojista

**Files:**
- Create: `src/lib/pedido/cnpj.ts`
- Test: `src/lib/pedido/cnpj.test.ts`
- Create: `src/lib/pedido/lojista.ts`
- Test: `src/lib/pedido/lojista.test.ts`

**Interfaces:**
- Consumes: nada das tarefas anteriores.
- Produces:
  - `normalizarCnpj(texto: string): string`, `cnpjValido(texto: string): boolean` e `formatarCnpj(texto: string): string`;
  - `type DadosLojista = { loja: string; cnpj: string; cidade: string; uf: string; comprador: string; observacoes: string }`;
  - `type CampoLojista = keyof DadosLojista` e `type ErrosLojista = Partial<Record<CampoLojista, string>>`;
  - `CAMPOS_LOJISTA` (ordem da tela), `LIMITE_OBSERVACOES = 500` e `UFS` (as 27 siglas);
  - `lojistaVazio(): DadosLojista` e `validarLojista(dados: DadosLojista): ErrosLojista`.

**Regras** (spec §8.7 e Decisão 5):
- **Obrigatórios:**
  - loja ou razão social;
  - cidade;
  - UF da lista;
  - comprador.
- **CNPJ:** opcional; se preenchido, precisa ser válido no formato numérico ou no alfanumérico.
- **Observações:** até 500 caracteres.
- **Mensagens de erro:**
  - "Informe o nome da loja ou a razão social.";
  - "CNPJ inválido. Confira os números e as letras.";
  - "Informe a cidade.";
  - "Escolha a UF.";
  - "Informe o nome de quem está comprando.";
  - "Use no máximo 500 caracteres.".

- [ ] **Step 1: Escrever os testes (falhando)**

Os vetores de teste foram conferidos com o algoritmo da Receita: `11.222.333/0001-81`, `11.444.777/0001-61`, `12.ABC.345/01DE-35` e `A1.B2C.3D4/E5F6-68` são válidos.

`src/lib/pedido/cnpj.test.ts`:
```ts
import { describe, expect, it } from 'vitest';
import { cnpjValido, formatarCnpj, normalizarCnpj } from './cnpj';

describe('normalizarCnpj', () => {
  it('tira pontuação e espaços e passa letras para maiúsculas', () => {
    expect(normalizarCnpj(' 11.222.333/0001-81 ')).toBe('11222333000181');
    expect(normalizarCnpj('12.abc.345/01de-35')).toBe('12ABC34501DE35');
  });
});

describe('cnpjValido', () => {
  it('aceita CNPJ numérico com ou sem pontuação', () => {
    expect(cnpjValido('11.222.333/0001-81')).toBe(true);
    expect(cnpjValido('11444777000161')).toBe(true);
  });

  it('aceita CNPJ alfanumérico (julho de 2026), também em minúsculas', () => {
    expect(cnpjValido('12.ABC.345/01DE-35')).toBe(true);
    expect(cnpjValido('12abc34501de35')).toBe(true);
    expect(cnpjValido('A1.B2C.3D4/E5F6-68')).toBe(true);
  });

  it('recusa dígito verificador errado', () => {
    expect(cnpjValido('11.222.333/0001-82')).toBe(false);
    expect(cnpjValido('12.ABC.345/01DE-36')).toBe(false);
  });

  it('recusa tamanho errado, letra nos dígitos verificadores e caracteres todos iguais', () => {
    expect(cnpjValido('')).toBe(false);
    expect(cnpjValido('11.222.333/0001-8')).toBe(false);
    expect(cnpjValido('11.222.333/0001-811')).toBe(false);
    expect(cnpjValido('12.ABC.345/01DE-3A')).toBe(false);
    expect(cnpjValido('00.000.000/0000-00')).toBe(false);
    expect(cnpjValido('CNPJ 11.222.333/0001-81')).toBe(false);
  });
});

describe('formatarCnpj', () => {
  it('formata no padrão XX.XXX.XXX/XXXX-XX', () => {
    expect(formatarCnpj('11222333000181')).toBe('11.222.333/0001-81');
    expect(formatarCnpj('12abc34501de35')).toBe('12.ABC.345/01DE-35');
  });

  it('devolve o texto aparado quando não tem 14 caracteres', () => {
    expect(formatarCnpj(' 123 ')).toBe('123');
  });
});
```

`src/lib/pedido/lojista.test.ts`:
```ts
import { describe, expect, it } from 'vitest';
import { lojistaVazio, UFS, validarLojista, type DadosLojista } from './lojista';

const completo: DadosLojista = {
  loja: 'Pet Shop Exemplo Ltda',
  cnpj: '',
  cidade: 'Chapecó',
  uf: 'SC',
  comprador: 'Maria',
  observacoes: '',
};

describe('validarLojista', () => {
  it('sem erros quando os obrigatórios estão preenchidos e CNPJ e observações ficam vazios', () => {
    expect(validarLojista(completo)).toEqual({});
  });

  it('aponta cada obrigatório vazio ou só com espaços', () => {
    expect(validarLojista({ ...lojistaVazio(), loja: '   ' })).toEqual({
      loja: 'Informe o nome da loja ou a razão social.',
      cidade: 'Informe a cidade.',
      uf: 'Escolha a UF.',
      comprador: 'Informe o nome de quem está comprando.',
    });
  });

  it('valida o CNPJ só quando preenchido', () => {
    expect(validarLojista({ ...completo, cnpj: '11.222.333/0001-81' })).toEqual({});
    expect(validarLojista({ ...completo, cnpj: '12.ABC.345/01DE-35' })).toEqual({});
    expect(validarLojista({ ...completo, cnpj: '11.222.333/0001-82' })).toEqual({
      cnpj: 'CNPJ inválido. Confira os números e as letras.',
    });
  });

  it('aceita só UF da lista e observações de até 500 caracteres', () => {
    expect(UFS).toHaveLength(27);
    expect(validarLojista({ ...completo, uf: 'XX' })).toEqual({ uf: 'Escolha a UF.' });
    expect(validarLojista({ ...completo, observacoes: 'a'.repeat(500) })).toEqual({});
    expect(validarLojista({ ...completo, observacoes: 'a'.repeat(501) })).toEqual({
      observacoes: 'Use no máximo 500 caracteres.',
    });
  });
});
```

- [ ] **Step 2: Rodar e ver falhar**

Run: `npm test -- src/lib/pedido`
Expected: FAIL nos dois arquivos (`Failed to resolve import "./cnpj"` e `"./lojista"`).

- [ ] **Step 3: Implementar o CNPJ e o lojista**

`src/lib/pedido/cnpj.ts`:
```ts
const PESOS = [6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2];

/** Tira pontuação e espaços e passa para maiúsculas: "12.abc.345/01de-35" → "12ABC34501DE35". */
export function normalizarCnpj(texto: string): string {
  return texto.toUpperCase().replace(/[^0-9A-Z]/g, '');
}

/** Módulo 11 da Receita; cada caractere vale o código ASCII menos 48 ("0"–"9" → 0–9, "A" → 17). */
function digitoVerificador(base: string): number {
  const pesos = PESOS.slice(PESOS.length - base.length);
  const soma = [...base].reduce((total, caractere, i) => total + (caractere.charCodeAt(0) - 48) * pesos[i], 0);
  const resto = soma % 11;
  return resto < 2 ? 0 : 11 - resto;
}

/**
 * CNPJ numérico ou alfanumérico (Receita Federal, a partir de julho de 2026): 12 caracteres de 0–9 ou A–Z
 * e 2 dígitos verificadores numéricos. Aceita com ou sem pontuação (spec §8.7).
 */
export function cnpjValido(texto: string): boolean {
  const cnpj = normalizarCnpj(texto);
  if (!/^[0-9A-Z]{12}[0-9]{2}$/.test(cnpj)) return false;
  if (/^(.)\1+$/.test(cnpj)) return false;
  const base = cnpj.slice(0, 12);
  const primeiro = digitoVerificador(base);
  const segundo = digitoVerificador(`${base}${primeiro}`);
  return cnpj.endsWith(`${primeiro}${segundo}`);
}

/** "11222333000181" → "11.222.333/0001-81". Texto que não tem 14 caracteres volta só aparado. */
export function formatarCnpj(texto: string): string {
  const c = normalizarCnpj(texto);
  if (c.length !== 14) return texto.trim();
  return `${c.slice(0, 2)}.${c.slice(2, 5)}.${c.slice(5, 8)}/${c.slice(8, 12)}-${c.slice(12)}`;
}
```

`src/lib/pedido/lojista.ts`:
```ts
import { cnpjValido } from './cnpj';

/** Formulário do lojista (spec §8.7), guardado junto com o pedido para os próximos pedidos. */
export type DadosLojista = {
  loja: string;
  cnpj: string;
  cidade: string;
  uf: string;
  comprador: string;
  observacoes: string;
};
export type CampoLojista = keyof DadosLojista;
export type ErrosLojista = Partial<Record<CampoLojista, string>>;

/** Ordem dos campos na tela: o primeiro com erro recebe o foco. */
export const CAMPOS_LOJISTA: readonly CampoLojista[] = ['loja', 'cnpj', 'cidade', 'uf', 'comprador', 'observacoes'];
export const LIMITE_OBSERVACOES = 500;
export const UFS = [
  'AC', 'AL', 'AP', 'AM', 'BA', 'CE', 'DF', 'ES', 'GO', 'MA', 'MT', 'MS', 'MG', 'PA',
  'PB', 'PR', 'PE', 'PI', 'RJ', 'RN', 'RS', 'RO', 'RR', 'SC', 'SP', 'SE', 'TO',
] as const;

export function lojistaVazio(): DadosLojista {
  return { loja: '', cnpj: '', cidade: '', uf: '', comprador: '', observacoes: '' };
}

export function validarLojista(dados: DadosLojista): ErrosLojista {
  const erros: ErrosLojista = {};
  if (!dados.loja.trim()) erros.loja = 'Informe o nome da loja ou a razão social.';
  if (dados.cnpj.trim() && !cnpjValido(dados.cnpj)) erros.cnpj = 'CNPJ inválido. Confira os números e as letras.';
  if (!dados.cidade.trim()) erros.cidade = 'Informe a cidade.';
  if (!(UFS as readonly string[]).includes(dados.uf)) erros.uf = 'Escolha a UF.';
  if (!dados.comprador.trim()) erros.comprador = 'Informe o nome de quem está comprando.';
  if (dados.observacoes.length > LIMITE_OBSERVACOES) erros.observacoes = `Use no máximo ${LIMITE_OBSERVACOES} caracteres.`;
  return erros;
}
```

- [ ] **Step 4: Rodar os testes e a checagem de tipos**

Run: `npm test && npm run typecheck`
Expected: 224 testes passando (+11), sem erros de tipo.

- [ ] **Step 5: Commit**

```bash
git add src/lib/pedido/
git commit -m "feat: validação do CNPJ numérico e alfanumérico e dos dados do lojista"
```

---

### Task 3: Pedido salvo no navegador (modelo e store)

**Files:**
- Create: `src/lib/pedido/pedido.ts`
- Test: `src/lib/pedido/pedido.test.ts`
- Create: `src/lib/pedido/armazem.ts`
- Test: `src/lib/pedido/armazem.test.ts`

**Interfaces:**
- Consumes: `QUANTIDADE_MAXIMA`, `totalDe` e `Quantidades` (Tarefa 1); `CAMPOS_LOJISTA`, `LIMITE_OBSERVACOES`, `lojistaVazio` e `DadosLojista` (Tarefa 2).
- Produces:
  - `VERSAO_PEDIDO = 1`;
  - `type ItemPedido = { produtoId: string; nome: string; quantidades: Quantidades }`;
  - `type Pedido = { versao: 1; itens: ItemPedido[]; lojista: DadosLojista }`;
  - `pedidoVazio(): Pedido` e `lerPedidoSalvo(texto: string | null): Pedido`;
  - `itemDoPedido(pedido: Pedido, produtoId: string): ItemPedido | undefined`;
  - `totalDoItem(item: ItemPedido): number` e `totalDoPedido(pedido: Pedido): number`;
  - `salvarItem(pedido: Pedido, item: ItemPedido): Pedido` e `removerItem(pedido: Pedido, produtoId: string): Pedido`;
  - `limparItens(pedido: Pedido): Pedido` e `definirLojista(pedido: Pedido, dados: Partial<DadosLojista>): Pedido`;
  - `CHAVE_PEDIDO = 'ra-pedido-v1'`;
  - `type ArmazemPedido = { assinar; obter; obterServidor; atualizar; persistente; esquecer }`;
  - `criarArmazemPedido(obterArmazenamento: () => Storage | null): ArmazemPedido` e a instância do site `armazemPedido`.

**Regras** (Decisões 1 e 6):
- **O que só vale para testes:** `esquecer()` e a injeção do `Storage` em `criarArmazemPedido`.
- **Contrato do `useSyncExternalStore`:**
  - `obter()` devolve o mesmo objeto enquanto nada muda;
  - `obterServidor()` devolve sempre o mesmo pedido vazio.
- **`atualizar(fn)`:**
  - relê o `localStorage` antes de aplicar `fn`;
  - grava só se `fn` devolver outro objeto;
  - avisa quem assina quando o pedido muda.
- **Transformações que não mudam nada devolvem o mesmo objeto:** `removerItem` com produto ausente e `limparItens` com pedido vazio. Assim nada é gravado.

- [ ] **Step 1: Escrever os testes (falhando)**

`src/lib/pedido/pedido.test.ts`:
```ts
import { describe, expect, it } from 'vitest';
import {
  definirLojista,
  itemDoPedido,
  lerPedidoSalvo,
  limparItens,
  pedidoVazio,
  removerItem,
  salvarItem,
  totalDoItem,
  totalDoPedido,
  type ItemPedido,
  type Pedido,
} from './pedido';

const coleira: ItemPedido = { produtoId: 'coleira-teste', nome: 'Coleira Teste', quantidades: { 'n-03|azul': 10, 'n-04|preto': 5 } };
const cinto: ItemPedido = { produtoId: 'cinto-teste', nome: 'Cinto Teste', quantidades: { _: 6 } };
const lojista = { loja: 'Pet Shop', cnpj: '', cidade: 'Chapecó', uf: 'SC', comprador: 'Maria', observacoes: '' };

const salvo = (dados: unknown) => JSON.stringify(dados);

describe('lerPedidoSalvo', () => {
  it('lê o pedido gravado', () => {
    const pedido: Pedido = { versao: 1, itens: [coleira, cinto], lojista };
    expect(lerPedidoSalvo(salvo(pedido))).toEqual(pedido);
  });

  it('sem nada salvo, JSON inválido, outra versão ou formato estranho viram pedido vazio', () => {
    for (const texto of [null, '', '{', '[]', 'null', '42', salvo({ versao: 2, itens: [coleira], lojista })]) {
      expect(lerPedidoSalvo(texto)).toEqual(pedidoVazio());
    }
  });

  it('descarta quantidades fora de 1 a 9999, não inteiras ou que não são número', () => {
    const quantidades = { a: 0, b: -1, c: 1.5, d: 10000, e: '3', f: null, g: 9999, h: 1 };
    const pedido = lerPedidoSalvo(salvo({ versao: 1, itens: [{ produtoId: 'p', nome: 'P', quantidades }], lojista }));
    expect(pedido.itens[0].quantidades).toEqual({ g: 9999, h: 1 });
  });

  it('descarta item sem produto, sem nenhuma quantidade válida ou repetido, e usa o id quando falta o nome', () => {
    const itens = [
      { nome: 'Sem id', quantidades: { _: 1 } },
      { produtoId: 'vazio', nome: 'Vazio', quantidades: { _: 0 } },
      { produtoId: 'cinto-teste', quantidades: { _: 6 } },
      { produtoId: 'cinto-teste', nome: 'Repetido', quantidades: { _: 9 } },
      'texto',
    ];
    expect(lerPedidoSalvo(salvo({ versao: 1, itens, lojista })).itens).toEqual([
      { produtoId: 'cinto-teste', nome: 'cinto-teste', quantidades: { _: 6 } },
    ]);
  });

  it('lê só campos de texto do lojista e corta as observações em 500 caracteres', () => {
    const pedido = lerPedidoSalvo(salvo({ versao: 1, itens: 'x', lojista: { loja: 42, cidade: 'Chapecó', observacoes: 'a'.repeat(600) } }));
    expect(pedido.itens).toEqual([]);
    expect(pedido.lojista).toEqual({ loja: '', cnpj: '', cidade: 'Chapecó', uf: '', comprador: '', observacoes: 'a'.repeat(500) });
  });
});

describe('salvarItem', () => {
  it('põe o produto no fim do pedido', () => {
    const pedido = salvarItem(salvarItem(pedidoVazio(), coleira), cinto);
    expect(pedido.itens.map((i) => i.produtoId)).toEqual(['coleira-teste', 'cinto-teste']);
  });

  it('atualizar mantém o lugar do produto', () => {
    const antes = salvarItem(salvarItem(pedidoVazio(), coleira), cinto);
    const depois = salvarItem(antes, { ...coleira, quantidades: { 'n-03|azul': 1 } });
    expect(depois.itens.map((i) => i.produtoId)).toEqual(['coleira-teste', 'cinto-teste']);
    expect(itemDoPedido(depois, 'coleira-teste')?.quantidades).toEqual({ 'n-03|azul': 1 });
  });

  it('com total 0, tira o produto do pedido', () => {
    const pedido = salvarItem(salvarItem(pedidoVazio(), coleira), { ...coleira, quantidades: {} });
    expect(pedido.itens).toEqual([]);
  });

  it('descarta quantidades inválidas ao gravar', () => {
    const pedido = salvarItem(pedidoVazio(), { ...cinto, quantidades: { _: 6, x: 0, y: 1.5 } });
    expect(pedido.itens[0].quantidades).toEqual({ _: 6 });
  });
});

describe('remover, limpar e lojista', () => {
  const cheio = { ...salvarItem(salvarItem(pedidoVazio(), coleira), cinto), lojista };

  it('removerItem tira só aquele produto; produto ausente devolve o mesmo pedido', () => {
    expect(removerItem(cheio, 'coleira-teste').itens).toEqual([cinto]);
    expect(removerItem(cheio, 'nao-existe')).toBe(cheio);
  });

  it('limparItens tira os produtos e mantém os dados do lojista', () => {
    expect(limparItens(cheio)).toEqual({ versao: 1, itens: [], lojista });
    const vazio = pedidoVazio();
    expect(limparItens(vazio)).toBe(vazio);
  });

  it('definirLojista troca só os campos informados', () => {
    expect(definirLojista(cheio, { cidade: 'Joaçaba' }).lojista).toEqual({ ...lojista, cidade: 'Joaçaba' });
  });

  it('totais do item e do pedido', () => {
    expect(totalDoItem(coleira)).toBe(15);
    expect(totalDoPedido(cheio)).toBe(21);
  });
});
```

`src/lib/pedido/armazem.test.ts` (usa o jsdom por causa do `window` e do `StorageEvent`):
```ts
// @vitest-environment jsdom
import { describe, expect, it, vi } from 'vitest';
import { CHAVE_PEDIDO, criarArmazemPedido } from './armazem';
import { limparItens, pedidoVazio, salvarItem, type ItemPedido } from './pedido';

const coleira: ItemPedido = { produtoId: 'coleira-teste', nome: 'Coleira Teste', quantidades: { 'n-03|azul': 10 } };
const cinto: ItemPedido = { produtoId: 'cinto-teste', nome: 'Cinto Teste', quantidades: { _: 6 } };
const comItens = (...itens: ItemPedido[]) => JSON.stringify({ ...pedidoVazio(), itens });

/** Um localStorage em memória, com getItem/setItem espionáveis. */
function armazenamentoFalso(inicial: string | null = null) {
  const dados = new Map<string, string>();
  if (inicial !== null) dados.set(CHAVE_PEDIDO, inicial);
  return {
    dados,
    getItem: vi.fn((chave: string) => dados.get(chave) ?? null),
    setItem: vi.fn((chave: string, valor: string) => {
      dados.set(chave, valor);
    }),
  };
}

const comoStorage = (falso: ReturnType<typeof armazenamentoFalso>) => falso as unknown as Storage;

describe('criarArmazemPedido', () => {
  it('começa com o que está salvo e devolve sempre o mesmo objeto enquanto nada muda', () => {
    const local = armazenamentoFalso(comItens(coleira));
    const armazem = criarArmazemPedido(() => comoStorage(local));
    const primeiro = armazem.obter();
    expect(primeiro.itens).toEqual([coleira]);
    expect(armazem.obter()).toBe(primeiro);
    expect(armazem.obterServidor()).toEqual(pedidoVazio());
    expect(armazem.obterServidor()).toBe(armazem.obterServidor());
    expect(armazem.persistente()).toBe(true);
  });

  it('atualizar grava o JSON com a versão e avisa quem assina', () => {
    const local = armazenamentoFalso();
    const armazem = criarArmazemPedido(() => comoStorage(local));
    const ouvinte = vi.fn();
    armazem.assinar(ouvinte);
    armazem.atualizar((p) => salvarItem(p, coleira));
    expect(JSON.parse(local.dados.get(CHAVE_PEDIDO)!)).toEqual({ ...pedidoVazio(), itens: [coleira] });
    expect(ouvinte).toHaveBeenCalledTimes(1);
    expect(armazem.obter().itens).toEqual([coleira]);
  });

  it('relê o armazenamento antes de gravar, para não apagar o que outra aba gravou', () => {
    const local = armazenamentoFalso();
    const armazem = criarArmazemPedido(() => comoStorage(local));
    expect(armazem.obter().itens).toEqual([]);
    local.dados.set(CHAVE_PEDIDO, comItens(cinto)); // outra aba, antes do evento "storage" chegar
    armazem.atualizar((p) => salvarItem(p, coleira));
    expect(JSON.parse(local.dados.get(CHAVE_PEDIDO)!).itens).toEqual([cinto, coleira]);
  });

  it('a mudança feita em outra aba chega pelo evento "storage"; outras chaves são ignoradas', () => {
    const local = armazenamentoFalso();
    const armazem = criarArmazemPedido(() => comoStorage(local));
    const ouvinte = vi.fn();
    const cancelar = armazem.assinar(ouvinte);
    armazem.obter();
    window.dispatchEvent(new StorageEvent('storage', { key: 'outra-chave' }));
    expect(ouvinte).not.toHaveBeenCalled();
    local.dados.set(CHAVE_PEDIDO, comItens(cinto));
    window.dispatchEvent(new StorageEvent('storage', { key: CHAVE_PEDIDO }));
    expect(ouvinte).toHaveBeenCalledTimes(1);
    expect(armazem.obter().itens).toEqual([cinto]);
    cancelar();
    local.dados.set(CHAVE_PEDIDO, comItens(coleira));
    window.dispatchEvent(new StorageEvent('storage', { key: CHAVE_PEDIDO }));
    expect(ouvinte).toHaveBeenCalledTimes(1);
  });

  it('transformação que não muda nada não grava nem avisa', () => {
    const local = armazenamentoFalso();
    const armazem = criarArmazemPedido(() => comoStorage(local));
    const ouvinte = vi.fn();
    armazem.assinar(ouvinte);
    armazem.obter();
    armazem.atualizar(limparItens);
    expect(local.setItem).not.toHaveBeenCalled();
    expect(ouvinte).not.toHaveBeenCalled();
  });

  it('JSON corrompido vira pedido vazio, e a próxima gravação conserta', () => {
    const local = armazenamentoFalso('{corrompido');
    const armazem = criarArmazemPedido(() => comoStorage(local));
    expect(armazem.obter()).toEqual(pedidoVazio());
    armazem.atualizar((p) => salvarItem(p, cinto));
    expect(JSON.parse(local.dados.get(CHAVE_PEDIDO)!).itens).toEqual([cinto]);
  });

  it('sem localStorage (getItem lança, como no modo privado), funciona em memória e não é persistente', () => {
    const local = armazenamentoFalso();
    local.getItem.mockImplementation(() => {
      throw new DOMException('negado', 'SecurityError');
    });
    const armazem = criarArmazemPedido(() => comoStorage(local));
    expect(armazem.obter()).toEqual(pedidoVazio());
    expect(armazem.persistente()).toBe(false);
    armazem.atualizar((p) => salvarItem(p, coleira));
    expect(armazem.obter().itens).toEqual([coleira]);
    expect(local.setItem).not.toHaveBeenCalled();
  });

  it('acessar o localStorage lança: também cai para a memória', () => {
    const armazem = criarArmazemPedido(() => {
      throw new DOMException('negado', 'SecurityError');
    });
    armazem.atualizar((p) => salvarItem(p, cinto));
    expect(armazem.obter().itens).toEqual([cinto]);
    expect(armazem.persistente()).toBe(false);
  });

  it('cota cheia: o pedido continua em memória, avisa quem assina e deixa de ser persistente', () => {
    const local = armazenamentoFalso();
    local.setItem.mockImplementation(() => {
      throw new DOMException('cheio', 'QuotaExceededError');
    });
    const armazem = criarArmazemPedido(() => comoStorage(local));
    const ouvinte = vi.fn();
    armazem.assinar(ouvinte);
    armazem.atualizar((p) => salvarItem(p, coleira));
    expect(armazem.obter().itens).toEqual([coleira]);
    expect(ouvinte).toHaveBeenCalledTimes(1);
    expect(armazem.persistente()).toBe(false);
    armazem.atualizar((p) => salvarItem(p, cinto));
    expect(armazem.obter().itens).toEqual([coleira, cinto]);
  });

  it('esquecer() volta a ler do armazenamento (só para testes)', () => {
    const local = armazenamentoFalso(comItens(coleira));
    const armazem = criarArmazemPedido(() => comoStorage(local));
    expect(armazem.obter().itens).toEqual([coleira]);
    local.dados.set(CHAVE_PEDIDO, comItens(cinto));
    armazem.esquecer();
    expect(armazem.obter().itens).toEqual([cinto]);
  });
});
```

- [ ] **Step 2: Rodar e ver falhar**

Run: `npm test -- src/lib/pedido/pedido src/lib/pedido/armazem`
Expected: FAIL nos dois arquivos (`Failed to resolve import "./pedido"` e `"./armazem"`).

- [ ] **Step 3: Implementar o modelo do pedido**

`src/lib/pedido/pedido.ts`:
```ts
import { QUANTIDADE_MAXIMA, totalDe, type Quantidades } from '../grade/quantidades';
import { CAMPOS_LOJISTA, LIMITE_OBSERVACOES, lojistaVazio, type DadosLojista } from './lojista';

export const VERSAO_PEDIDO = 1;

/** Um produto no pedido. `nome` é uma cópia, usada só no aviso de remoção (o produto pode ter saído do catálogo). */
export type ItemPedido = { produtoId: string; nome: string; quantidades: Quantidades };
export type Pedido = { versao: typeof VERSAO_PEDIDO; itens: ItemPedido[]; lojista: DadosLojista };

export function pedidoVazio(): Pedido {
  return { versao: VERSAO_PEDIDO, itens: [], lojista: lojistaVazio() };
}

type Objeto = Record<string, unknown>;

function ehObjeto(valor: unknown): valor is Objeto {
  return typeof valor === 'object' && valor !== null && !Array.isArray(valor);
}

function lerQuantidades(valor: unknown): Record<string, number> {
  const quantidades: Record<string, number> = {};
  if (!ehObjeto(valor)) return quantidades;
  for (const [chave, n] of Object.entries(valor)) {
    if (chave && typeof n === 'number' && Number.isInteger(n) && n >= 1 && n <= QUANTIDADE_MAXIMA) quantidades[chave] = n;
  }
  return quantidades;
}

function lerItem(valor: unknown): ItemPedido | null {
  if (!ehObjeto(valor)) return null;
  const { produtoId, nome } = valor;
  if (typeof produtoId !== 'string' || !produtoId) return null;
  const quantidades = lerQuantidades(valor.quantidades);
  if (Object.keys(quantidades).length === 0) return null;
  return { produtoId, nome: typeof nome === 'string' && nome ? nome : produtoId, quantidades };
}

function lerLojista(valor: unknown): DadosLojista {
  const dados = lojistaVazio();
  if (!ehObjeto(valor)) return dados;
  for (const campo of CAMPOS_LOJISTA) {
    const texto = valor[campo];
    if (typeof texto === 'string') dados[campo] = texto;
  }
  dados.observacoes = dados.observacoes.slice(0, LIMITE_OBSERVACOES);
  return dados;
}

/**
 * Lê o pedido do localStorage (spec §8.7) sem confiar no conteúdo: JSON inválido ou de outra versão vira pedido
 * vazio; itens e quantidades inválidos são descartados; um produto repetido fica só com a primeira ocorrência.
 */
export function lerPedidoSalvo(texto: string | null): Pedido {
  if (!texto) return pedidoVazio();
  let dados: unknown;
  try {
    dados = JSON.parse(texto);
  } catch {
    return pedidoVazio();
  }
  if (!ehObjeto(dados) || dados.versao !== VERSAO_PEDIDO) return pedidoVazio();
  const itens: ItemPedido[] = [];
  for (const bruto of Array.isArray(dados.itens) ? dados.itens : []) {
    const item = lerItem(bruto);
    if (item && !itens.some((i) => i.produtoId === item.produtoId)) itens.push(item);
  }
  return { versao: VERSAO_PEDIDO, itens, lojista: lerLojista(dados.lojista) };
}

export function itemDoPedido(pedido: Pedido, produtoId: string): ItemPedido | undefined {
  return pedido.itens.find((i) => i.produtoId === produtoId);
}

export function totalDoItem(item: ItemPedido): number {
  return totalDe(item.quantidades);
}

export function totalDoPedido(pedido: Pedido): number {
  return pedido.itens.reduce((total, item) => total + totalDoItem(item), 0);
}

export function removerItem(pedido: Pedido, produtoId: string): Pedido {
  if (!itemDoPedido(pedido, produtoId)) return pedido;
  return { ...pedido, itens: pedido.itens.filter((i) => i.produtoId !== produtoId) };
}

/** Grava a grade de um produto (spec §8.5): o item mantém o lugar; com total 0, sai do pedido. */
export function salvarItem(pedido: Pedido, item: ItemPedido): Pedido {
  const quantidades = lerQuantidades(item.quantidades);
  if (Object.keys(quantidades).length === 0) return removerItem(pedido, item.produtoId);
  const novo: ItemPedido = { produtoId: item.produtoId, nome: item.nome, quantidades };
  const itens = itemDoPedido(pedido, item.produtoId)
    ? pedido.itens.map((i) => (i.produtoId === item.produtoId ? novo : i))
    : [...pedido.itens, novo];
  return { ...pedido, itens };
}

/** "Limpar pedido" e "Sim, limpar pedido": tira os produtos e mantém os dados do lojista. */
export function limparItens(pedido: Pedido): Pedido {
  return pedido.itens.length === 0 ? pedido : { ...pedido, itens: [] };
}

export function definirLojista(pedido: Pedido, dados: Partial<DadosLojista>): Pedido {
  return { ...pedido, lojista: { ...pedido.lojista, ...dados } };
}
```

- [ ] **Step 4: Implementar a store**

`src/lib/pedido/armazem.ts`:
```ts
import { lerPedidoSalvo, pedidoVazio, type Pedido } from './pedido';

/** Chave do pedido no localStorage (spec §8.7). */
export const CHAVE_PEDIDO = 'ra-pedido-v1';

type Ouvinte = () => void;

export type ArmazemPedido = {
  /** Para o useSyncExternalStore: avisa as mudanças feitas nesta aba e nas outras. */
  assinar: (ouvinte: Ouvinte) => () => void;
  /** O pedido atual: o mesmo objeto enquanto nada muda. */
  obter: () => Pedido;
  /** No servidor e na hidratação o pedido é sempre vazio, porque o HTML é estático. */
  obterServidor: () => Pedido;
  /** Relê o armazenamento (outra aba pode ter gravado), aplica a transformação, grava e avisa. */
  atualizar: (transformar: (pedido: Pedido) => Pedido) => Pedido;
  /** false quando o localStorage falhou: o pedido vive só em memória e some ao fechar a página. */
  persistente: () => boolean;
  /** Só para testes: esquece o pedido em memória e volta a ler do armazenamento. */
  esquecer: () => void;
};

export function criarArmazemPedido(obterArmazenamento: () => Storage | null): ArmazemPedido {
  const vazio = pedidoVazio();
  const ouvintes = new Set<Ouvinte>();
  let atual: Pedido | null = null;
  let textoLido: string | null = null;
  let disponivel = true;

  function armazenamento(): Storage | null {
    if (!disponivel) return null;
    try {
      const encontrado = obterArmazenamento();
      if (!encontrado) disponivel = false;
      return encontrado;
    } catch {
      disponivel = false;
      return null;
    }
  }

  /** Lê o armazenamento; se o texto não mudou, devolve o mesmo objeto. Sem armazenamento, fica a memória. */
  function sincronizar(): Pedido {
    const local = armazenamento();
    if (local) {
      try {
        const texto = local.getItem(CHAVE_PEDIDO);
        if (atual === null || texto !== textoLido) {
          textoLido = texto;
          atual = lerPedidoSalvo(texto);
        }
        return atual;
      } catch {
        disponivel = false;
      }
    }
    atual ??= pedidoVazio();
    return atual;
  }

  function gravar(pedido: Pedido) {
    const local = armazenamento();
    if (!local) return;
    const texto = JSON.stringify(pedido);
    try {
      local.setItem(CHAVE_PEDIDO, texto);
      textoLido = texto;
    } catch {
      disponivel = false;
    }
  }

  function avisar() {
    for (const ouvinte of ouvintes) ouvinte();
  }

  function aoMudarEmOutraAba(evento: StorageEvent) {
    // key null: a outra aba chamou localStorage.clear().
    if (evento.key !== null && evento.key !== CHAVE_PEDIDO) return;
    const antes = atual;
    if (sincronizar() !== antes) avisar();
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
    obter: () => atual ?? sincronizar(),
    obterServidor: () => vazio,
    atualizar(transformar) {
      const antes = atual;
      const base = sincronizar();
      const novo = transformar(base);
      if (novo !== base) {
        atual = novo;
        gravar(novo);
      }
      if (novo !== antes) avisar();
      return novo;
    },
    persistente() {
      if (atual === null) sincronizar();
      return disponivel;
    },
    esquecer() {
      atual = null;
      textoLido = null;
      disponivel = true;
    },
  };
}

/** O pedido do site: um por navegador, no localStorage. */
export const armazemPedido = criarArmazemPedido(() => (typeof window === 'undefined' ? null : window.localStorage));
```

- [ ] **Step 5: Rodar os testes e a checagem de tipos**

Run: `npm test && npm run typecheck`
Expected: 247 testes passando (+23), sem erros de tipo.

- [ ] **Step 6: Commit**

```bash
git add src/lib/pedido/
git commit -m "feat: pedido no localStorage com versão de esquema, memória de reserva e sincronização entre abas"
```

---

### Task 4: Reconciliação do pedido com o catálogo

**Files:**
- Create: `src/lib/pedido/reconciliar.ts`
- Test: `src/lib/pedido/reconciliar.test.ts`

**Interfaces:**
- Consumes:
  - o tipo `ProdutoIndice` e `gerarCatalogo` (`src/lib/conteudo/indice.ts`, fase 2; `gerarCatalogo` só nos testes);
  - `plural` (`src/lib/texto/plural.ts`);
  - `Pedido`, `ItemPedido` e `pedidoVazio` (Tarefa 3).
- Produces:
  - `type Remocao = { tipo: 'produto'; produtoId; nome } | { tipo: 'grade'; produtoId; nome } | { tipo: 'celulas'; produtoId; nome; quantidade }`;
  - `reconciliar(pedido: Pedido, produtos: readonly ProdutoIndice[]): { pedido: Pedido; remocoes: Remocao[] }`;
  - `textoRemocao(remocao: Remocao): string`.

**Regras** (spec §8.7 e Decisão 4):
- **Produto inexistente ou inativo** (fora do `catalogo.json`): sai do pedido, e o aviso usa o nome guardado no item.
- **Produto existe, mas nenhuma célula vale** (a grade mudou de forma): sai, com "a grade mudou".
- **Só algumas células inválidas:** saem só elas, com a contagem.
- **Produto renomeado:** o nome é atualizado sem aviso.
- **Sem mudança:** devolve o mesmo objeto de pedido.

- [ ] **Step 1: Escrever o teste (falhando)**

`src/lib/pedido/reconciliar.test.ts`:
```ts
import { describe, expect, it } from 'vitest';
import { conteudoExemplo } from '../conteudo/exemplo';
import { gerarCatalogo } from '../conteudo/indice';
import { pedidoVazio, type ItemPedido, type Pedido } from './pedido';
import { reconciliar, textoRemocao } from './reconciliar';

const produtos = gerarCatalogo(conteudoExemplo(), '2026-10-01T12:00:00.000Z').produtos;
const lojista = { loja: 'Pet Shop', cnpj: '', cidade: 'Chapecó', uf: 'SC', comprador: 'Maria', observacoes: '' };
const comItens = (...itens: ItemPedido[]): Pedido => ({ ...pedidoVazio(), itens, lojista });

const cinto: ItemPedido = { produtoId: 'cinto-teste', nome: 'Cinto Teste', quantidades: { _: 6 } };
const coleira: ItemPedido = { produtoId: 'coleira-teste', nome: 'Coleira Teste', quantidades: { 'n-03|azul': 10 } };

describe('reconciliar', () => {
  it('pedido em dia volta o mesmo objeto, sem remoções', () => {
    const pedido = comItens(cinto, coleira);
    const resultado = reconciliar(pedido, produtos);
    expect(resultado.pedido).toBe(pedido);
    expect(resultado.remocoes).toEqual([]);
  });

  it('tira o produto que saiu do catálogo (inexistente ou inativo), com o nome guardado', () => {
    const conteudo = conteudoExemplo();
    conteudo.produtos[0] = { ...conteudo.produtos[0], ativo: false };
    const semCinto = gerarCatalogo(conteudo, '2026-10-01T12:00:00.000Z').produtos;
    const guia: ItemPedido = { produtoId: 'guia-antiga', nome: 'Guia Antiga', quantidades: { _: 3 } };
    const { pedido, remocoes } = reconciliar(comItens(guia, cinto, coleira), semCinto);
    expect(pedido.itens).toEqual([coleira]);
    expect(pedido.lojista).toEqual(lojista);
    expect(remocoes).toEqual([
      { tipo: 'produto', produtoId: 'guia-antiga', nome: 'Guia Antiga' },
      { tipo: 'produto', produtoId: 'cinto-teste', nome: 'Cinto Teste' },
    ]);
  });

  it('tira só as células inválidas (combinação indisponível ou valor removido) e conta quantas saíram', () => {
    const item: ItemPedido = { ...coleira, quantidades: { 'n-02|azul': 2, 'n-03|azul': 10, 'n-09|preto': 1 } };
    const { pedido, remocoes } = reconciliar(comItens(cinto, item), produtos);
    expect(pedido.itens).toEqual([cinto, { ...coleira, quantidades: { 'n-03|azul': 10 } }]);
    expect(remocoes).toEqual([{ tipo: 'celulas', produtoId: 'coleira-teste', nome: 'Coleira Teste', quantidade: 2 }]);
  });

  it('tira o produto cuja grade mudou de forma (nenhuma célula vale mais)', () => {
    const item: ItemPedido = { ...cinto, quantidades: { 'n-02': 3 } };
    const { pedido, remocoes } = reconciliar(comItens(item, coleira), produtos);
    expect(pedido.itens).toEqual([coleira]);
    expect(remocoes).toEqual([{ tipo: 'grade', produtoId: 'cinto-teste', nome: 'Cinto Teste' }]);
  });

  it('atualiza o nome de um produto renomeado, sem aviso', () => {
    const { pedido, remocoes } = reconciliar(comItens({ ...cinto, nome: 'Nome Antigo' }), produtos);
    expect(pedido.itens).toEqual([cinto]);
    expect(remocoes).toEqual([]);
  });
});

describe('textoRemocao', () => {
  it('explica cada remoção em português, com singular e plural', () => {
    expect(textoRemocao({ tipo: 'produto', produtoId: 'x', nome: 'Guia Antiga' })).toBe(
      'Guia Antiga foi removido porque saiu do catálogo.',
    );
    expect(textoRemocao({ tipo: 'grade', produtoId: 'x', nome: 'Cinto Teste' })).toBe(
      'Cinto Teste foi removido porque a grade mudou. Monte a grade de novo.',
    );
    expect(textoRemocao({ tipo: 'celulas', produtoId: 'x', nome: 'Coleira Teste', quantidade: 1 })).toBe(
      'Coleira Teste: 1 variação saiu do catálogo.',
    );
    expect(textoRemocao({ tipo: 'celulas', produtoId: 'x', nome: 'Coleira Teste', quantidade: 2 })).toBe(
      'Coleira Teste: 2 variações saíram do catálogo.',
    );
  });
});
```

- [ ] **Step 2: Rodar e ver falhar**

Run: `npm test -- src/lib/pedido/reconciliar`
Expected: FAIL (`Failed to resolve import "./reconciliar"`).

- [ ] **Step 3: Implementar**

`src/lib/pedido/reconciliar.ts`:
```ts
import type { ProdutoIndice } from '../conteudo/indice';
import { plural } from '../texto/plural';
import type { ItemPedido, Pedido } from './pedido';

export type Remocao =
  | { tipo: 'produto'; produtoId: string; nome: string }
  | { tipo: 'grade'; produtoId: string; nome: string }
  | { tipo: 'celulas'; produtoId: string; nome: string; quantidade: number };

export type Reconciliacao = { pedido: Pedido; remocoes: Remocao[] };

/**
 * Compara o pedido salvo com o `/catalogo.json` (spec §8.7): tira produtos inexistentes ou inativos e células
 * inválidas, e atualiza o nome dos produtos. Sem mudança, devolve o mesmo objeto de pedido.
 */
export function reconciliar(pedido: Pedido, produtos: readonly ProdutoIndice[]): Reconciliacao {
  const porId = new Map(produtos.map((p) => [p.id, p]));
  const remocoes: Remocao[] = [];
  const itens: ItemPedido[] = [];
  let mudou = false;
  for (const item of pedido.itens) {
    const produto = porId.get(item.produtoId);
    if (!produto) {
      remocoes.push({ tipo: 'produto', produtoId: item.produtoId, nome: item.nome });
      mudou = true;
      continue;
    }
    const validas = new Set(produto.celulas);
    const chaves = Object.keys(item.quantidades);
    const mantidas = chaves.filter((chave) => validas.has(chave));
    if (mantidas.length === 0) {
      remocoes.push({ tipo: 'grade', produtoId: item.produtoId, nome: produto.nome });
      mudou = true;
      continue;
    }
    if (mantidas.length < chaves.length) {
      remocoes.push({ tipo: 'celulas', produtoId: item.produtoId, nome: produto.nome, quantidade: chaves.length - mantidas.length });
    }
    if (mantidas.length < chaves.length || item.nome !== produto.nome) {
      mudou = true;
      const quantidades = Object.fromEntries(mantidas.map((chave) => [chave, item.quantidades[chave]]));
      itens.push({ produtoId: item.produtoId, nome: produto.nome, quantidades });
    } else {
      itens.push(item);
    }
  }
  return { pedido: mudou ? { ...pedido, itens } : pedido, remocoes };
}

/** Uma linha da faixa "Atualizamos seu pedido". */
export function textoRemocao(remocao: Remocao): string {
  switch (remocao.tipo) {
    case 'produto':
      return `${remocao.nome} foi removido porque saiu do catálogo.`;
    case 'grade':
      return `${remocao.nome} foi removido porque a grade mudou. Monte a grade de novo.`;
    case 'celulas':
      return `${remocao.nome}: ${remocao.quantidade} ${plural(remocao.quantidade, 'variação saiu', 'variações saíram')} do catálogo.`;
  }
}
```

- [ ] **Step 4: Rodar os testes e a checagem de tipos**

Run: `npm test && npm run typecheck`
Expected: 253 testes passando (+6), sem erros de tipo.

- [ ] **Step 5: Commit**

```bash
git add src/lib/pedido/reconciliar.ts src/lib/pedido/reconciliar.test.ts
git commit -m "feat: reconciliação do pedido com o catalogo.json"
```

---

### Task 5: Resumo do pedido, mensagem e link do WhatsApp

**Files:**
- Create: `src/lib/pedido/resumo.ts`
- Create: `src/lib/pedido/mensagem.ts`
- Create: `src/lib/pedido/whatsapp.ts`
- Test: `src/lib/pedido/mensagem.test.ts` (cobre os três)

**Interfaces:**
- Consumes:
  - `CHAVE_SEM_EIXOS` e `chaveCelula` (`src/lib/grade/celulas.ts`);
  - o tipo `ProdutoIndice` (fase 2);
  - `plural`;
  - `formatarCnpj`, `lojistaVazio` e `DadosLojista` (Tarefa 2);
  - `Pedido` e `ItemPedido` (Tarefa 3).
- Produces:
  - `type LinhaResumo = { rotulo: string; ref: string | null; celulas: { rotulo: string; quantidade: number }[]; quantidade: number }`;
  - `type ResumoItem = { produto: ProdutoIndice; linhas: LinhaResumo[]; total: number; semEixos: boolean }`;
  - `resumirItem(item: ItemPedido, produto: ProdutoIndice): ResumoItem | null` e `resumirPedido(pedido: Pedido, produtos: readonly ProdutoIndice[]): ResumoItem[]`;
  - `textoLinha(linha: LinhaResumo): string`, que gera "Nº 05 (Ref. 1596): Preto 10 · Vermelho 5", "Nº 08: 4 un." ou "Quantidade: 6 un.";
  - `dataHora(d: Date): string` e `montarMensagem({ nomeLoja, lojista, itens, agora }): string`;
  - `LIMITE_MENSAGEM_WHATSAPP = 3000`, `linkWhatsApp(numero: string, mensagem?: string): string` e `cabeNoLink(mensagem: string, limite?: number): boolean`.

**Regras** (spec §8.7 e Decisões 13 e 14):
- **Ordem:** valores principais na ordem do eixo, e células na ordem do eixo secundário, não na ordem em que foram digitadas.
- **Título do produto:** "*N) Nome*", com " (Ref. X)" quando há ref geral.
- **Variações:** a ref do valor principal vai na linha da variação.
- **Subtotal:** "Subtotal: N un." só em produto com eixos.
- **Total:** "*Total: N un. em M produto(s)*".
- **Opcionais:** a parte "· CNPJ …" e a linha "Obs.: …" só aparecem quando preenchidas.
- **Data:** "Gerado em dd/mm/aaaa hh:mm", no fuso do navegador.

- [ ] **Step 1: Escrever o teste (falhando)**

`src/lib/pedido/mensagem.test.ts`:
```ts
import { describe, expect, it } from 'vitest';
import { conteudoExemplo } from '../conteudo/exemplo';
import { gerarCatalogo } from '../conteudo/indice';
import { lojistaVazio, type DadosLojista } from './lojista';
import { dataHora, montarMensagem } from './mensagem';
import { pedidoVazio, type ItemPedido, type Pedido } from './pedido';
import { resumirPedido, textoLinha } from './resumo';
import { cabeNoLink, LIMITE_MENSAGEM_WHATSAPP, linkWhatsApp } from './whatsapp';

/** Catálogo de exemplo com as três formas: cinto sem eixos, bainha com um eixo e coleira com dois. */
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

const coleira: ItemPedido = {
  produtoId: 'coleira-teste',
  nome: 'Coleira Teste',
  // Fora da ordem dos eixos de propósito: a mensagem segue a ordem da grade.
  quantidades: { 'n-04|azul': 6, 'n-03|azul': 5, 'n-03|preto': 10 },
};
const cinto: ItemPedido = { produtoId: 'cinto-teste', nome: 'Cinto Teste', quantidades: { _: 6 } };
const bainha: ItemPedido = { produtoId: 'bainha-teste', nome: 'Bainha Teste', quantidades: { '12': 2, '10': 4 } };

const lojista: DadosLojista = {
  loja: ' Pet Shop Exemplo Ltda ',
  cnpj: '11222333000181',
  cidade: 'Chapecó',
  uf: 'SC',
  comprador: 'Maria',
  observacoes: 'entregar junto com o pedido anterior',
};
const agora = new Date(2026, 9, 1, 14, 32);
const comItens = (...itens: ItemPedido[]): Pedido => ({ ...pedidoVazio(), itens });

describe('resumirPedido', () => {
  it('agrupa por valor principal na ordem dos eixos, com a ref da variação', () => {
    const [resumo] = resumirPedido(comItens(coleira), produtos());
    expect(resumo.total).toBe(21);
    expect(resumo.semEixos).toBe(false);
    expect(resumo.linhas.map(textoLinha)).toEqual(['Nº 03 (Ref. 1594): Preto 10 · Azul 5', 'Nº 04 (Ref. 1595): Azul 6']);
  });

  it('um eixo mostra "N un." por valor; sem eixos, "Quantidade"', () => {
    const [bainhaResumo, cintoResumo] = resumirPedido(comItens(bainha, cinto), produtos());
    expect(bainhaResumo.linhas.map(textoLinha)).toEqual(['10": 4 un.', '12" (Ref. 2312): 2 un.']);
    expect(cintoResumo.linhas.map(textoLinha)).toEqual(['Quantidade: 6 un.']);
    expect(cintoResumo.semEixos).toBe(true);
  });

  it('ignora produto que o catálogo não tem e células inválidas', () => {
    const fantasma: ItemPedido = { produtoId: 'nao-existe', nome: 'Fantasma', quantidades: { _: 1 } };
    const comInvalida: ItemPedido = { ...coleira, quantidades: { 'n-02|azul': 3, 'n-03|preto': 1 } };
    const resumos = resumirPedido(comItens(fantasma, comInvalida), produtos());
    expect(resumos).toHaveLength(1);
    expect(resumos[0].linhas.map(textoLinha)).toEqual(['Nº 03 (Ref. 1594): Preto 1']);
  });
});

describe('montarMensagem', () => {
  it('segue o formato do spec: cabeçalho, produtos numerados, subtotais, total e observações', () => {
    const itens = resumirPedido(comItens(coleira, cinto, bainha), produtos());
    expect(montarMensagem({ nomeLoja: 'Real Acessórios', lojista, itens, agora })).toBe(
      [
        '*PEDIDO · Real Acessórios*',
        'Gerado em 01/10/2026 14:32 pelo catálogo online',
        'Loja: Pet Shop Exemplo Ltda · CNPJ 11.222.333/0001-81',
        'Cidade: Chapecó/SC · Comprador: Maria',
        '',
        '*1) Coleira Teste*',
        'Nº 03 (Ref. 1594): Preto 10 · Azul 5',
        'Nº 04 (Ref. 1595): Azul 6',
        'Subtotal: 21 un.',
        '',
        '*2) Cinto Teste* (Ref. 1727)',
        'Quantidade: 6 un.',
        '',
        '*3) Bainha Teste* (Ref. 23)',
        '10": 4 un.',
        '12" (Ref. 2312): 2 un.',
        'Subtotal: 6 un.',
        '',
        '*Total: 33 un. em 3 produtos*',
        'Obs.: entregar junto com o pedido anterior',
      ].join('\n'),
    );
  });

  it('sem CNPJ e sem observações, essas partes não aparecem; 1 produto no singular', () => {
    const itens = resumirPedido(comItens(cinto), produtos());
    const semOpcionais = { ...lojista, cnpj: '  ', observacoes: '   ' };
    expect(montarMensagem({ nomeLoja: 'Real Acessórios', lojista: semOpcionais, itens, agora })).toBe(
      [
        '*PEDIDO · Real Acessórios*',
        'Gerado em 01/10/2026 14:32 pelo catálogo online',
        'Loja: Pet Shop Exemplo Ltda',
        'Cidade: Chapecó/SC · Comprador: Maria',
        '',
        '*1) Cinto Teste* (Ref. 1727)',
        'Quantidade: 6 un.',
        '',
        '*Total: 6 un. em 1 produto*',
      ].join('\n'),
    );
  });

  it('formata o CNPJ alfanumérico', () => {
    const itens = resumirPedido(comItens(cinto), produtos());
    const texto = montarMensagem({ nomeLoja: 'Real Acessórios', lojista: { ...lojista, cnpj: '12abc34501de35' }, itens, agora });
    expect(texto).toContain('Loja: Pet Shop Exemplo Ltda · CNPJ 12.ABC.345/01DE-35');
  });

  it('não quebra com lojista vazio', () => {
    expect(montarMensagem({ nomeLoja: 'Real Acessórios', lojista: lojistaVazio(), itens: [], agora })).toContain(
      '*Total: 0 un. em 0 produtos*',
    );
  });
});

describe('dataHora', () => {
  it('usa dois dígitos no dia, no mês, na hora e nos minutos', () => {
    expect(dataHora(new Date(2027, 0, 5, 8, 7))).toBe('05/01/2027 08:07');
  });
});

describe('WhatsApp', () => {
  it('monta o link do wa.me com e sem texto, codificando a mensagem', () => {
    expect(linkWhatsApp('554935552636')).toBe('https://wa.me/554935552636');
    expect(linkWhatsApp('554935552636', '*PEDIDO · Real*\nNº 05: 4 un.')).toBe(
      'https://wa.me/554935552636?text=*PEDIDO%20%C2%B7%20Real*%0AN%C2%BA%2005%3A%204%20un.',
    );
  });

  it('o limite inicial é 3.000 caracteres, contando o texto sem codificar', () => {
    expect(LIMITE_MENSAGEM_WHATSAPP).toBe(3000);
    expect(cabeNoLink('a'.repeat(3000))).toBe(true);
    expect(cabeNoLink('a'.repeat(3001))).toBe(false);
  });
});
```

- [ ] **Step 2: Rodar e ver falhar**

Run: `npm test -- src/lib/pedido/mensagem`
Expected: FAIL (`Failed to resolve import "./mensagem"`).

- [ ] **Step 3: Implementar o resumo**

`src/lib/pedido/resumo.ts`:
```ts
import type { ProdutoIndice } from '../conteudo/indice';
import { CHAVE_SEM_EIXOS, chaveCelula } from '../grade/celulas';
import type { ItemPedido, Pedido } from './pedido';

export type CelulaResumo = { rotulo: string; quantidade: number };
/** Uma linha do item no pedido e na mensagem: um valor principal, ou "Quantidade" sem eixos. */
export type LinhaResumo = { rotulo: string; ref: string | null; celulas: CelulaResumo[]; quantidade: number };
export type ResumoItem = { produto: ProdutoIndice; linhas: LinhaResumo[]; total: number; semEixos: boolean };

/** As células preenchidas de um item, na ordem dos eixos (spec §8.7). Null se nenhuma célula vale. */
export function resumirItem(item: ItemPedido, produto: ProdutoIndice): ResumoItem | null {
  const validas = new Set(produto.celulas);
  const quantidade = (chave: string) => (validas.has(chave) ? (item.quantidades[chave] ?? 0) : 0);
  const { principal, secundario } = produto;
  const linhas: LinhaResumo[] = [];
  if (!principal) {
    const n = quantidade(CHAVE_SEM_EIXOS);
    if (n > 0) linhas.push({ rotulo: 'Quantidade', ref: null, celulas: [], quantidade: n });
  } else {
    for (const p of principal.valores) {
      if (!secundario) {
        const n = quantidade(chaveCelula(p.id, null));
        if (n > 0) linhas.push({ rotulo: p.rotulo, ref: p.ref, celulas: [], quantidade: n });
        continue;
      }
      const celulas = secundario.valores
        .map((s) => ({ rotulo: s.rotulo, quantidade: quantidade(chaveCelula(p.id, s.id)) }))
        .filter((c) => c.quantidade > 0);
      if (celulas.length > 0) {
        linhas.push({ rotulo: p.rotulo, ref: p.ref, celulas, quantidade: celulas.reduce((total, c) => total + c.quantidade, 0) });
      }
    }
  }
  if (linhas.length === 0) return null;
  return { produto, linhas, total: linhas.reduce((total, l) => total + l.quantidade, 0), semEixos: !principal };
}

/** Os itens do pedido, na ordem de inclusão, com o que o catálogo atual reconhece. */
export function resumirPedido(pedido: Pedido, produtos: readonly ProdutoIndice[]): ResumoItem[] {
  const porId = new Map(produtos.map((p) => [p.id, p]));
  return pedido.itens.flatMap((item) => {
    const produto = porId.get(item.produtoId);
    const resumo = produto ? resumirItem(item, produto) : null;
    return resumo ? [resumo] : [];
  });
}

/** "Nº 05 (Ref. 1596): Preto 10 · Vermelho 5", "Nº 08: 4 un." ou "Quantidade: 6 un." */
export function textoLinha(linha: LinhaResumo): string {
  const cabeca = linha.ref ? `${linha.rotulo} (Ref. ${linha.ref})` : linha.rotulo;
  const corpo =
    linha.celulas.length > 0 ? linha.celulas.map((c) => `${c.rotulo} ${c.quantidade}`).join(' · ') : `${linha.quantidade} un.`;
  return `${cabeca}: ${corpo}`;
}
```

- [ ] **Step 4: Implementar a mensagem e o link**

`src/lib/pedido/mensagem.ts`:
```ts
import { plural } from '../texto/plural';
import { formatarCnpj } from './cnpj';
import type { DadosLojista } from './lojista';
import { textoLinha, type ResumoItem } from './resumo';

export type DadosMensagem = { nomeLoja: string; lojista: DadosLojista; itens: readonly ResumoItem[]; agora: Date };

const doisDigitos = (n: number) => String(n).padStart(2, '0');

/** "01/10/2026 14:32", no fuso do navegador do lojista. */
export function dataHora(d: Date): string {
  return `${doisDigitos(d.getDate())}/${doisDigitos(d.getMonth() + 1)}/${d.getFullYear()} ${doisDigitos(d.getHours())}:${doisDigitos(d.getMinutes())}`;
}

/** Mensagem do pedido para o WhatsApp, no formato da spec §8.7. */
export function montarMensagem({ nomeLoja, lojista, itens, agora }: DadosMensagem): string {
  const cnpj = lojista.cnpj.trim() ? ` · CNPJ ${formatarCnpj(lojista.cnpj)}` : '';
  const linhas = [
    `*PEDIDO · ${nomeLoja}*`,
    `Gerado em ${dataHora(agora)} pelo catálogo online`,
    `Loja: ${lojista.loja.trim()}${cnpj}`,
    `Cidade: ${lojista.cidade.trim()}/${lojista.uf} · Comprador: ${lojista.comprador.trim()}`,
  ];
  itens.forEach((item, i) => {
    const ref = item.produto.ref ? ` (Ref. ${item.produto.ref})` : '';
    linhas.push('', `*${i + 1}) ${item.produto.nome}*${ref}`, ...item.linhas.map(textoLinha));
    if (!item.semEixos) linhas.push(`Subtotal: ${item.total} un.`);
  });
  const total = itens.reduce((soma, item) => soma + item.total, 0);
  linhas.push('', `*Total: ${total} un. em ${itens.length} ${plural(itens.length, 'produto', 'produtos')}*`);
  const observacoes = lojista.observacoes.trim();
  if (observacoes) linhas.push(`Obs.: ${observacoes}`);
  return linhas.join('\n');
}
```

`src/lib/pedido/whatsapp.ts`:
```ts
/**
 * Maior mensagem que vai inteira no link do WhatsApp (spec §8.7), contando o texto sem codificar. Valor inicial,
 * a validar em aparelhos reais: se o WhatsApp cortar mensagens menores, baixe aqui.
 */
export const LIMITE_MENSAGEM_WHATSAPP = 3000;

export function linkWhatsApp(numero: string, mensagem?: string): string {
  return mensagem ? `https://wa.me/${numero}?text=${encodeURIComponent(mensagem)}` : `https://wa.me/${numero}`;
}

export function cabeNoLink(mensagem: string, limite = LIMITE_MENSAGEM_WHATSAPP): boolean {
  return mensagem.length <= limite;
}
```

- [ ] **Step 5: Rodar os testes e a checagem de tipos**

Run: `npm test && npm run typecheck`
Expected: 263 testes passando (+10), sem erros de tipo.

- [ ] **Step 6: Commit**

```bash
git add src/lib/pedido/
git commit -m "feat: resumo do pedido, mensagem e link do WhatsApp"
```

---

### Task 6: Base da interface (hooks do pedido, media query, controle de quantidade e diálogo de confirmação)

**Files:**
- Modify: `vitest.setup.ts` (`matchMedia` falso para o jsdom)
- Create: `src/componentes/comum/teste-janela.ts` (só para testes)
- Create: `src/componentes/pedido/usePedido.ts`
- Test: `src/componentes/pedido/usePedido.test.tsx`
- Create: `src/componentes/grade/useMidia.ts`
- Test: `src/componentes/grade/useMidia.test.tsx`
- Create: `src/componentes/grade/selecionar.ts`
- Create: `src/componentes/grade/ControleQuantidade.tsx`
- Test: `src/componentes/grade/ControleQuantidade.test.tsx`
- Create: `src/componentes/comum/DialogoConfirmacao.tsx`
- Test: `src/componentes/comum/DialogoConfirmacao.test.tsx`
- Modify: `src/app/globals.css` (utilidade `hachura`)

**Interfaces:**
- Consumes: `armazemPedido` e `Pedido` (Tarefa 3); `lerQuantidade` e `QUANTIDADE_MAXIMA` (Tarefa 1); `salvarItem` (Tarefa 3, só no teste).
- Produces:
  - `usePedido(): Pedido`, `usePedidoPersistente(): boolean` e `useHidratado(): boolean`;
  - `useMidia(consulta: string): boolean`, que vale `false` no servidor e na hidratação;
  - `selecionarAoFocar`: os handlers `onFocus`, `onMouseUp` e `onBlur` que fazem "digitar substitui o valor";
  - `ControleQuantidade({ rotulo, valor, aoMudar })`: "− campo +", com os nomes acessíveis `rotulo`, `Diminuir <rotulo>` e `Aumentar <rotulo>`;
  - `DialogoConfirmacao({ aberto, titulo, children, confirmar, cancelar = 'Cancelar', aoConfirmar, aoFechar })`, com o foco inicial em "Cancelar";
  - `definirLarguraDaJanela(largura)`, só para testes;
  - a classe `hachura` do Tailwind.

**Regras:**
- O campo do `ControleQuantidade` não tem `maxLength`. Com ele, colar "1.000" viraria "1.00"; quem limita é o `lerQuantidade`.
- O campo seleciona o texto ao receber o foco. Quando o foco vem de um clique, o `mouseup` seguinte é ignorado uma vez, para não desfazer a seleção.
- O `DialogoConfirmacao` chama `aoFechar` em "Cancelar", no Esc e quando o `<dialog>` fecha. Por isso `aoFechar` precisa aceitar ser chamado mais de uma vez.

- [ ] **Step 1: Preparar o jsdom para o `matchMedia`**

O jsdom 30 não implementa `matchMedia`. Em `vitest.setup.ts`, acrescente antes do `afterEach(() => cleanup());`:
```ts
// O jsdom não implementa matchMedia (usado pela grade para escolher planilha ou sanfona). Esta versão entende
// "(min-width: Npx)" contra window.innerWidth e avisa "change" quando a janela é redimensionada.
class ListaDeMidiaFalsa extends EventTarget {
  readonly media: string;
  onchange = null;
  constructor(media: string) {
    super();
    this.media = media;
    window.addEventListener('resize', () => this.dispatchEvent(new Event('change')));
  }
  get matches(): boolean {
    const minimo = /\(min-width:\s*(\d+)px\)/.exec(this.media);
    return minimo !== null && window.innerWidth >= Number(minimo[1]);
  }
  addListener(ouvinte: EventListener) {
    this.addEventListener('change', ouvinte);
  }
  removeListener(ouvinte: EventListener) {
    this.removeEventListener('change', ouvinte);
  }
}

if (typeof window !== 'undefined' && !window.matchMedia) {
  const listas = new Map<string, ListaDeMidiaFalsa>();
  window.matchMedia = (media: string) => {
    let lista = listas.get(media);
    if (!lista) {
      lista = new ListaDeMidiaFalsa(media);
      listas.set(media, lista);
    }
    return lista as unknown as MediaQueryList;
  };
}
```

A largura padrão do jsdom é 1024 px: sem mudança, a grade de dois eixos aparece como planilha nos testes.

`src/componentes/comum/teste-janela.ts`:
```ts
/** Só para testes: muda a largura da janela do jsdom e avisa o matchMedia falso do vitest.setup.ts. */
export function definirLarguraDaJanela(largura: number): void {
  Object.defineProperty(window, 'innerWidth', { configurable: true, writable: true, value: largura });
  window.dispatchEvent(new Event('resize'));
}
```

- [ ] **Step 2: Escrever os testes (falhando)**

`src/componentes/pedido/usePedido.test.tsx`:
```tsx
// @vitest-environment jsdom
import { act, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import { armazemPedido } from '@/lib/pedido/armazem';
import { salvarItem } from '@/lib/pedido/pedido';
import { usePedido, usePedidoPersistente } from './usePedido';

function Contador() {
  const pedido = usePedido();
  const persistente = usePedidoPersistente();
  return (
    <p>
      {pedido.itens.length} no pedido · {persistente ? 'salvo' : 'só nesta página'}
    </p>
  );
}

describe('usePedido', () => {
  beforeEach(() => {
    localStorage.clear();
    armazemPedido.esquecer();
  });

  it('mostra o pedido salvo e acompanha as mudanças', () => {
    render(<Contador />);
    expect(screen.getByText('0 no pedido · salvo')).toBeInTheDocument();
    act(() => {
      armazemPedido.atualizar((p) => salvarItem(p, { produtoId: 'cinto-teste', nome: 'Cinto Teste', quantidades: { _: 6 } }));
    });
    expect(screen.getByText('1 no pedido · salvo')).toBeInTheDocument();
    expect(JSON.parse(localStorage.getItem('ra-pedido-v1')!).itens).toHaveLength(1);
  });
});
```

`src/componentes/grade/useMidia.test.tsx`:
```tsx
// @vitest-environment jsdom
import { act, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { definirLarguraDaJanela } from '@/componentes/comum/teste-janela';
import { useMidia } from './useMidia';

function Layout() {
  return <p>{useMidia('(min-width: 900px)') ? 'planilha' : 'sanfona'}</p>;
}

describe('useMidia', () => {
  afterEach(() => definirLarguraDaJanela(1024));

  it('acompanha a largura da janela', () => {
    definirLarguraDaJanela(1024);
    render(<Layout />);
    expect(screen.getByText('planilha')).toBeInTheDocument();
    act(() => definirLarguraDaJanela(899));
    expect(screen.getByText('sanfona')).toBeInTheDocument();
    act(() => definirLarguraDaJanela(900));
    expect(screen.getByText('planilha')).toBeInTheDocument();
  });
});
```

`src/componentes/grade/ControleQuantidade.test.tsx`:
```tsx
// @vitest-environment jsdom
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { ControleQuantidade } from './ControleQuantidade';

describe('ControleQuantidade', () => {
  it('tem rótulo acessível nos três controles e soma ou subtrai 1', () => {
    const aoMudar = vi.fn();
    render(<ControleQuantidade rotulo="Nº 05, Preto" valor={3} aoMudar={aoMudar} />);
    expect(screen.getByRole('textbox', { name: 'Nº 05, Preto' })).toHaveValue('3');
    fireEvent.click(screen.getByRole('button', { name: 'Aumentar Nº 05, Preto' }));
    expect(aoMudar).toHaveBeenLastCalledWith(4);
    fireEvent.click(screen.getByRole('button', { name: 'Diminuir Nº 05, Preto' }));
    expect(aoMudar).toHaveBeenLastCalledWith(2);
  });

  it('desabilita "−" em 0 e "+" em 9999', () => {
    const { rerender } = render(<ControleQuantidade rotulo="Quantidade" valor={0} aoMudar={vi.fn()} />);
    expect(screen.getByRole('button', { name: 'Diminuir Quantidade' })).toBeDisabled();
    rerender(<ControleQuantidade rotulo="Quantidade" valor={9999} aoMudar={vi.fn()} />);
    expect(screen.getByRole('button', { name: 'Aumentar Quantidade' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Diminuir Quantidade' })).toBeEnabled();
  });

  it('o campo lê só dígitos ("1.000" → 1000, "-5" → 5) e limita a 9999', () => {
    const aoMudar = vi.fn();
    render(<ControleQuantidade rotulo="Quantidade" valor={0} aoMudar={aoMudar} />);
    const campo = screen.getByRole('textbox', { name: 'Quantidade' });
    fireEvent.change(campo, { target: { value: '1.000' } });
    expect(aoMudar).toHaveBeenLastCalledWith(1000);
    fireEvent.change(campo, { target: { value: '-5' } });
    expect(aoMudar).toHaveBeenLastCalledWith(5);
    fireEvent.change(campo, { target: { value: '123456' } });
    expect(aoMudar).toHaveBeenLastCalledWith(9999);
  });

  it('ao focar, seleciona o valor inteiro: digitar substitui', () => {
    render(<ControleQuantidade rotulo="Quantidade" valor={12} aoMudar={vi.fn()} />);
    const campo = screen.getByRole<HTMLInputElement>('textbox', { name: 'Quantidade' });
    fireEvent.focus(campo);
    expect([campo.selectionStart, campo.selectionEnd]).toEqual([0, 2]);
  });
});
```

`src/componentes/comum/DialogoConfirmacao.test.tsx`:
```tsx
// @vitest-environment jsdom
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { DialogoConfirmacao } from './DialogoConfirmacao';

function renderizar(aberto: boolean, aoConfirmar = vi.fn(), aoFechar = vi.fn()) {
  return render(
    <DialogoConfirmacao aberto={aberto} titulo="Limpar a grade?" confirmar="Limpar" aoConfirmar={aoConfirmar} aoFechar={aoFechar}>
      <p>As quantidades voltam a zero.</p>
    </DialogoConfirmacao>,
  );
}

describe('DialogoConfirmacao', () => {
  it('aberto, mostra o título e o texto, com o foco em "Cancelar"', () => {
    renderizar(true);
    const dialogo = screen.getByRole('dialog', { name: 'Limpar a grade?' });
    expect(dialogo).toHaveAttribute('open');
    expect(screen.getByText('As quantidades voltam a zero.')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Cancelar' })).toHaveFocus();
  });

  it('"Cancelar" chama aoFechar e o botão de confirmação chama aoConfirmar', () => {
    const aoConfirmar = vi.fn();
    const aoFechar = vi.fn();
    renderizar(true, aoConfirmar, aoFechar);
    fireEvent.click(screen.getByRole('button', { name: 'Cancelar' }));
    expect(aoFechar).toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: 'Limpar' }));
    expect(aoConfirmar).toHaveBeenCalledTimes(1);
  });

  it('fecha quando aberto volta a false', () => {
    const { rerender } = renderizar(true);
    const dialogo = document.querySelector('dialog')!;
    rerender(
      <DialogoConfirmacao aberto={false} titulo="Limpar a grade?" confirmar="Limpar" aoConfirmar={vi.fn()} aoFechar={vi.fn()} />,
    );
    expect(dialogo).not.toHaveAttribute('open');
  });
});
```

- [ ] **Step 3: Rodar e ver falhar**

Run: `npm test -- src/componentes/pedido src/componentes/grade src/componentes/comum`
Expected: FAIL nos quatro arquivos, porque os módulos ainda não existem.

- [ ] **Step 4: Implementar os hooks**

`src/componentes/pedido/usePedido.ts`:
```ts
import { useSyncExternalStore } from 'react';
import { armazemPedido } from '@/lib/pedido/armazem';
import type { Pedido } from '@/lib/pedido/pedido';

/** O pedido do localStorage. No HTML estático e na hidratação é vazio; logo depois, o do navegador. */
export function usePedido(): Pedido {
  return useSyncExternalStore(armazemPedido.assinar, armazemPedido.obter, armazemPedido.obterServidor);
}

/** false quando o localStorage não funciona (modo privado, cota cheia): o pedido some ao fechar a página. */
export function usePedidoPersistente(): boolean {
  return useSyncExternalStore(armazemPedido.assinar, armazemPedido.persistente, () => true);
}

const semAssinatura = () => () => {};

/** true só no navegador, depois da hidratação. */
export function useHidratado(): boolean {
  return useSyncExternalStore(semAssinatura, () => true, () => false);
}
```

`src/componentes/grade/useMidia.ts`:
```ts
import { useCallback, useSyncExternalStore } from 'react';

/** true quando a media query vale. No HTML estático e na hidratação é false: o layout do celular vem primeiro. */
export function useMidia(consulta: string): boolean {
  const assinar = useCallback(
    (avisar: () => void) => {
      const lista = window.matchMedia(consulta);
      lista.addEventListener('change', avisar);
      return () => lista.removeEventListener('change', avisar);
    },
    [consulta],
  );
  return useSyncExternalStore(assinar, () => window.matchMedia(consulta).matches, () => false);
}
```

- [ ] **Step 5: Implementar o controle de quantidade, o diálogo e a hachura**

`src/componentes/grade/selecionar.ts`:
```ts
import type { FocusEvent, MouseEvent } from 'react';

/**
 * "Digitar substitui o valor" (spec §8.5): o campo seleciona todo o texto ao receber o foco. Quando o foco vem de
 * um clique, o mouseup logo depois desfaria a seleção em alguns navegadores; por isso ele é ignorado uma vez.
 */
export const selecionarAoFocar = {
  onFocus(e: FocusEvent<HTMLInputElement>) {
    e.currentTarget.select();
    e.currentTarget.dataset.recemFocado = 'sim';
  },
  onMouseUp(e: MouseEvent<HTMLInputElement>) {
    if (e.currentTarget.dataset.recemFocado) e.preventDefault();
    delete e.currentTarget.dataset.recemFocado;
  },
  onBlur(e: FocusEvent<HTMLInputElement>) {
    delete e.currentTarget.dataset.recemFocado;
  },
};
```

`src/componentes/grade/ControleQuantidade.tsx`:
```tsx
'use client';

import { lerQuantidade, QUANTIDADE_MAXIMA } from '@/lib/grade/quantidades';
import { selecionarAoFocar } from './selecionar';

type Props = { rotulo: string; valor: number; aoMudar: (n: number) => void };

const BOTAO =
  'grid size-11 shrink-0 place-items-center border border-marinho bg-white text-lg font-bold text-marinho hover:bg-caramelo-claro disabled:cursor-not-allowed disabled:border-borda disabled:bg-white disabled:text-cinza';

/** "− campo +" da grade (spec §8.5): botões de 44 px e campo numérico em que digitar substitui o valor. */
export function ControleQuantidade({ rotulo, valor, aoMudar }: Props) {
  return (
    <div className="flex shrink-0 items-stretch">
      <button type="button" aria-label={`Diminuir ${rotulo}`} disabled={valor <= 0} onClick={() => aoMudar(valor - 1)} className={BOTAO}>
        −
      </button>
      <input
        type="text"
        inputMode="numeric"
        autoComplete="off"
        aria-label={rotulo}
        value={String(valor)}
        onChange={(e) => aoMudar(lerQuantidade(e.target.value))}
        {...selecionarAoFocar}
        className={`h-11 w-14 border-y border-marinho text-center font-mono text-sm ${
          valor > 0 ? 'bg-caramelo-claro font-semibold text-caramelo-acao' : 'bg-white text-tinta'
        }`}
      />
      <button
        type="button"
        aria-label={`Aumentar ${rotulo}`}
        disabled={valor >= QUANTIDADE_MAXIMA}
        onClick={() => aoMudar(valor + 1)}
        className={BOTAO}
      >
        +
      </button>
    </div>
  );
}
```

`src/componentes/comum/DialogoConfirmacao.tsx`:
```tsx
'use client';

import { useEffect, useId, useRef, type ReactNode } from 'react';

type Props = {
  aberto: boolean;
  titulo: string;
  children?: ReactNode;
  confirmar: string;
  cancelar?: string;
  aoConfirmar: () => void;
  /** Cancelar, Esc ou o próprio fechamento do diálogo. Precisa aceitar ser chamado mais de uma vez. */
  aoFechar: () => void;
};

/** Pergunta de confirmação num <dialog> modal. O foco começa em "Cancelar", a opção que não apaga nada. */
export function DialogoConfirmacao({ aberto, titulo, children, confirmar, cancelar = 'Cancelar', aoConfirmar, aoFechar }: Props) {
  const dialogo = useRef<HTMLDialogElement>(null);
  const botaoCancelar = useRef<HTMLButtonElement>(null);
  const id = useId();

  useEffect(() => {
    const d = dialogo.current;
    if (!d) return;
    if (aberto && !d.open) {
      d.showModal();
      botaoCancelar.current?.focus();
    }
    if (!aberto && d.open) d.close();
  }, [aberto]);

  return (
    <dialog
      ref={dialogo}
      aria-labelledby={`${id}-titulo`}
      onClose={aoFechar}
      className="m-auto w-[min(30rem,calc(100vw-2rem))] bg-concreto p-0 text-tinta backdrop:bg-marinho/70"
    >
      <div className="border-t-2 border-marinho p-5">
        <h2 id={`${id}-titulo`} className="texto-secao text-2xl text-marinho">
          {titulo}
        </h2>
        {children && <div className="mt-3 space-y-2 text-sm leading-relaxed">{children}</div>}
        <div className="mt-5 flex flex-wrap justify-end gap-2">
          <button
            ref={botaoCancelar}
            type="button"
            onClick={aoFechar}
            className="min-h-11 border border-marinho px-4 font-mono text-xs uppercase text-marinho hover:bg-white"
          >
            {cancelar}
          </button>
          <button
            type="button"
            onClick={aoConfirmar}
            className="min-h-11 bg-caramelo-acao px-4 text-sm font-bold uppercase tracking-wide text-white [font-stretch:80%] hover:bg-caramelo-acao/90"
          >
            {confirmar}
          </button>
        </div>
      </div>
    </dialog>
  );
}
```

Em `src/app/globals.css`, acrescente antes de `@utility texto-display {`:
```css
/* Células indisponíveis da grade de pedido (spec §8.5). */
@utility hachura {
  background-image: repeating-linear-gradient(135deg, var(--color-borda) 0 1px, transparent 1px 7px);
}
```

- [ ] **Step 6: Rodar os testes e a checagem de tipos**

Run: `npm test && npm run typecheck`
Expected: 272 testes passando (+9), sem erros de tipo.

- [ ] **Step 7: Commit**

```bash
git add vitest.setup.ts src/app/globals.css src/componentes/comum/ src/componentes/grade/ src/componentes/pedido/
git commit -m "feat: base da grade (controle de quantidade, diálogo de confirmação e hooks do pedido)"
```

---

### Task 7: Planilha da grade (dois eixos, ≥ 900 px)

**Files:**
- Create: `src/componentes/grade/PlanilhaGrade.tsx`
- Test: `src/componentes/grade/PlanilhaGrade.test.tsx`

**Interfaces:**
- Consumes: `chaveCelula`; `moverNaPlanilha`, `definirQuantidade`, `lerQuantidade`, `totalDaLinha`, `totalDaColuna`, `totalDe`, `Quantidades` e `VisaoGrade` (Tarefa 1); `selecionarAoFocar` (Tarefa 6).
- Produces: o componente cliente `PlanilhaGrade({ visao, quantidades, refDestacada, aoMudar, aoSelecionar })`, sem estado próprio de quantidades. O `GradePedido` (Tarefa 9) é o dono do estado.

**Regras** (spec §8.5 e Decisão 8):
- O nome da tabela é "Planilha: <eixo principal> × <eixo secundário>".
- As colunas são: eixo principal, "Medida" (quando algum valor tem medida), uma por valor secundário (com amostra no tipo cor) e "Total".
- Cada célula disponível é um campo com rótulo "Nº 05, Preto" e `data-chave`. A célula indisponível é um `<td class="hachura">` sem campo.
- Teclas:
  - ↑ ↓ ← → e Enter (desce) movem o foco com `moverNaPlanilha`;
  - Delete e Backspace zeram a célula;
  - com Ctrl, Alt ou Meta, nada é interceptado.
- O rodapé mostra "Total", os totais por coluna e o total geral. Os totais por linha ficam na última coluna; um total 0 fica vazio.
- `refDestacada` marca o `<tr>` com `aria-current="true"` e `caramelo-claro`.

- [ ] **Step 1: Escrever o teste (falhando)**

`src/componentes/grade/PlanilhaGrade.test.tsx`:
```tsx
// @vitest-environment jsdom
import { fireEvent, render, screen, within } from '@testing-library/react';
import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { conteudoExemplo, gradeTamanhoCor, produtoExemplo } from '@/lib/conteudo/exemplo';
import type { Quantidades } from '@/lib/grade/quantidades';
import { visaoDaGrade } from '@/lib/grade/visao';
import { PlanilhaGrade } from './PlanilhaGrade';

// Nº 02, 03 e 04 × Preto e Azul; "Nº 02, Azul" é indisponível.
const visao = visaoDaGrade(produtoExemplo({ grade: gradeTamanhoCor() }), conteudoExemplo().cores);

function Planilha({ inicial = {}, refDestacada = null, aoSelecionar = () => {} }: {
  inicial?: Quantidades;
  refDestacada?: string | null;
  aoSelecionar?: (chave: string) => void;
}) {
  const [quantidades, setQuantidades] = useState(inicial);
  return (
    <PlanilhaGrade visao={visao} quantidades={quantidades} refDestacada={refDestacada} aoMudar={setQuantidades} aoSelecionar={aoSelecionar} />
  );
}

const campo = (nome: string) => screen.getByRole<HTMLInputElement>('textbox', { name: nome });
const teclar = (key: string) => fireEvent.keyDown(document.activeElement!, { key });
const linhaDe = (rotulo: string) => screen.getByRole('rowheader', { name: rotulo }).closest('tr')!;

describe('PlanilhaGrade', () => {
  it('tem cabeçalho com medida e total, e só os campos das células disponíveis', () => {
    render(<Planilha />);
    expect(screen.getAllByRole('columnheader').map((th) => th.textContent)).toEqual(['Tamanho', 'Medida', 'Preto', 'Azul', 'Total']);
    expect(screen.queryByRole('textbox', { name: 'Nº 02, Azul' })).toBeNull();
    expect(within(linhaDe('Nº 02')).getByText('indisponível')).toBeInTheDocument();
    expect(within(linhaDe('Nº 02')).getByText('1,5 × 33 cm')).toBeInTheDocument();
  });

  it('Tab segue a ordem de leitura, linha a linha, e as indisponíveis ficam fora', () => {
    render(<Planilha />);
    const campos = screen.getAllByRole('textbox');
    expect(campos.map((c) => c.getAttribute('aria-label'))).toEqual([
      'Nº 02, Preto',
      'Nº 03, Preto',
      'Nº 03, Azul',
      'Nº 04, Preto',
      'Nº 04, Azul',
    ]);
    expect(campos.every((c) => c.tabIndex === 0)).toBe(true);
  });

  it('as setas e o Enter movem o foco e pulam as células indisponíveis', () => {
    render(<Planilha />);
    campo('Nº 02, Preto').focus();
    teclar('ArrowRight'); // à direita só há a indisponível: fica
    expect(campo('Nº 02, Preto')).toHaveFocus();
    teclar('ArrowDown');
    expect(campo('Nº 03, Preto')).toHaveFocus();
    teclar('ArrowRight');
    expect(campo('Nº 03, Azul')).toHaveFocus();
    teclar('ArrowUp'); // acima, "Nº 02, Azul" é indisponível e depois vem a borda
    expect(campo('Nº 03, Azul')).toHaveFocus();
    teclar('Enter');
    expect(campo('Nº 04, Azul')).toHaveFocus();
    teclar('ArrowLeft');
    expect(campo('Nº 04, Preto')).toHaveFocus();
  });

  it('digitar substitui o valor; Delete e Backspace zeram a célula', () => {
    render(<Planilha inicial={{ 'n-03|azul': 12 }} />);
    const c = campo('Nº 03, Azul');
    fireEvent.focus(c);
    expect([c.selectionStart, c.selectionEnd]).toEqual([0, 2]);
    fireEvent.change(c, { target: { value: '7' } });
    expect(c).toHaveValue('7');
    expect(fireEvent.keyDown(c, { key: 'Delete' })).toBe(false);
    expect(c).toHaveValue('');
    fireEvent.change(c, { target: { value: '5' } });
    expect(fireEvent.keyDown(c, { key: 'Backspace' })).toBe(false);
    expect(c).toHaveValue('');
  });

  it('mostra os totais por linha, por coluna e o geral', () => {
    render(<Planilha inicial={{ 'n-03|preto': 10, 'n-03|azul': 6, 'n-04|azul': 1 }} />);
    expect(within(linhaDe('Nº 03')).getAllByRole('cell').at(-1)).toHaveTextContent('16');
    const rodape = within(linhaDe('Total')).getAllByRole('cell').map((td) => td.textContent);
    expect(rodape).toEqual(['', '10', '7', '17']);
    fireEvent.change(campo('Nº 02, Preto'), { target: { value: '3' } });
    expect(within(linhaDe('Total')).getAllByRole('cell').at(-1)).toHaveTextContent('20');
  });

  it('avisa qual célula foi selecionada', () => {
    const aoSelecionar = vi.fn();
    render(<Planilha aoSelecionar={aoSelecionar} />);
    fireEvent.focus(campo('Nº 03, Azul'));
    expect(aoSelecionar).toHaveBeenCalledWith('n-03|azul');
  });

  it('destaca a linha da referência pedida', () => {
    render(<Planilha refDestacada="1594" />);
    expect(linhaDe('Nº 03')).toHaveAttribute('aria-current', 'true');
    expect(document.querySelectorAll('tr[aria-current]')).toHaveLength(1);
  });
});
```

- [ ] **Step 2: Rodar e ver falhar**

Run: `npm test -- src/componentes/grade/PlanilhaGrade`
Expected: FAIL (`Failed to resolve import "./PlanilhaGrade"`).

- [ ] **Step 3: Implementar**

`src/componentes/grade/PlanilhaGrade.tsx`:
```tsx
'use client';

import { useRef, type KeyboardEvent } from 'react';
import { chaveCelula } from '@/lib/grade/celulas';
import { moverNaPlanilha, type Direcao } from '@/lib/grade/navegacao';
import { definirQuantidade, lerQuantidade, totalDaColuna, totalDaLinha, totalDe, type Quantidades } from '@/lib/grade/quantidades';
import type { VisaoGrade } from '@/lib/grade/visao';
import { selecionarAoFocar } from './selecionar';

type Props = {
  visao: VisaoGrade;
  quantidades: Quantidades;
  refDestacada: string | null;
  aoMudar: (quantidades: Quantidades) => void;
  /** A última célula focada: é a que "Preencher linha" copia. */
  aoSelecionar: (chave: string) => void;
};

const TECLAS: Partial<Record<string, Direcao>> = {
  ArrowUp: 'cima',
  ArrowDown: 'baixo',
  ArrowLeft: 'esquerda',
  ArrowRight: 'direita',
  Enter: 'baixo',
};

const FIXA = 'sticky left-0 z-10';

/** Planilha da grade com dois eixos (spec §8.5, tela ≥ 900 px): valores principais × secundários. */
export function PlanilhaGrade({ visao, quantidades, refDestacada, aoMudar, aoSelecionar }: Props) {
  const tabela = useRef<HTMLTableElement>(null);
  const { principal, secundario } = visao;
  if (!principal || !secundario) return null;
  const validas = new Set(visao.celulas);
  const temMedida = principal.valores.some((v) => v.medida);

  function focar(chave: string) {
    tabela.current?.querySelector<HTMLInputElement>(`input[data-chave="${chave}"]`)?.focus();
  }

  function aoTeclar(e: KeyboardEvent<HTMLInputElement>, chave: string) {
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    const direcao = TECLAS[e.key];
    if (direcao) {
      e.preventDefault();
      const proxima = moverNaPlanilha(visao, chave, direcao);
      if (proxima) focar(proxima);
    } else if (e.key === 'Delete' || e.key === 'Backspace') {
      e.preventDefault();
      aoMudar(definirQuantidade(quantidades, chave, 0));
    }
  }

  return (
    <div className="overflow-x-auto">
      <table
        ref={tabela}
        aria-label={`Planilha: ${principal.nome} × ${secundario.nome}`}
        className="w-full border-collapse border-t-2 border-marinho font-mono text-xs"
      >
        <thead>
          <tr className="border-b-2 border-marinho text-[10px] uppercase text-cinza">
            <th scope="col" className={`${FIXA} bg-marinho px-2 py-2 text-left font-semibold text-white`}>
              {principal.nome}
            </th>
            {temMedida && (
              <th scope="col" className="px-2 py-2 text-left font-normal">
                Medida
              </th>
            )}
            {secundario.valores.map((s) => (
              <th key={s.id} scope="col" className="px-1 py-2 font-normal">
                <span className="flex flex-col items-center gap-1">
                  {s.hex && <span aria-hidden="true" className="size-3.5 ring-1 ring-black/15" style={{ backgroundColor: s.hex }} />}
                  {s.rotulo}
                </span>
              </th>
            ))}
            <th scope="col" className="px-2 py-2 text-right font-normal">
              Total
            </th>
          </tr>
        </thead>
        <tbody>
          {principal.valores.map((p) => {
            const destacada = refDestacada !== null && p.ref === refDestacada;
            const totalLinha = totalDaLinha(visao, quantidades, p.id);
            return (
              <tr
                key={p.id}
                aria-current={destacada ? 'true' : undefined}
                className={`border-b border-borda ${destacada ? 'bg-caramelo-claro' : ''}`}
              >
                <th scope="row" className={`${FIXA} px-2 text-left font-semibold text-marinho ${destacada ? 'bg-caramelo-claro' : 'bg-papel'}`}>
                  {p.rotulo}
                </th>
                {temMedida && <td className="whitespace-nowrap px-2 text-cinza">{p.medida ?? '—'}</td>}
                {secundario.valores.map((s) => {
                  const chave = chaveCelula(p.id, s.id);
                  if (!validas.has(chave)) {
                    return (
                      <td key={s.id} className="hachura border-l border-borda">
                        <span className="sr-only">indisponível</span>
                      </td>
                    );
                  }
                  const n = quantidades[chave] ?? 0;
                  return (
                    <td key={s.id} className="border-l border-borda p-0">
                      <input
                        data-chave={chave}
                        type="text"
                        inputMode="numeric"
                        autoComplete="off"
                        aria-label={`${p.rotulo}, ${s.rotulo}`}
                        value={n > 0 ? String(n) : ''}
                        placeholder="–"
                        onChange={(e) => aoMudar(definirQuantidade(quantidades, chave, lerQuantidade(e.target.value)))}
                        onKeyDown={(e) => aoTeclar(e, chave)}
                        onFocus={(e) => {
                          selecionarAoFocar.onFocus(e);
                          aoSelecionar(chave);
                        }}
                        onMouseUp={selecionarAoFocar.onMouseUp}
                        onBlur={selecionarAoFocar.onBlur}
                        className={`block h-9 w-full min-w-14 text-center placeholder:text-cinza ${
                          n > 0 ? 'bg-caramelo-claro font-semibold text-caramelo-acao' : 'bg-white/70'
                        }`}
                      />
                    </td>
                  );
                })}
                <td className="px-2 text-right font-semibold text-marinho">{totalLinha > 0 ? totalLinha : ''}</td>
              </tr>
            );
          })}
        </tbody>
        <tfoot>
          <tr className="border-t-2 border-marinho font-semibold">
            <th scope="row" className={`${FIXA} bg-marinho px-2 py-2 text-left text-white`}>
              Total
            </th>
            {temMedida && <td />}
            {secundario.valores.map((s) => {
              const totalColuna = totalDaColuna(visao, quantidades, s.id);
              return (
                <td key={s.id} className="py-2 text-center text-marinho">
                  {totalColuna > 0 ? totalColuna : ''}
                </td>
              );
            })}
            <td className="px-2 py-2 text-right text-caramelo-acao">{totalDe(quantidades)}</td>
          </tr>
        </tfoot>
      </table>
    </div>
  );
}
```

- [ ] **Step 4: Rodar os testes e a checagem de tipos**

Run: `npm test && npm run typecheck`
Expected: 279 testes passando (+7), sem erros de tipo.

- [ ] **Step 5: Commit**

```bash
git add src/componentes/grade/PlanilhaGrade.tsx src/componentes/grade/PlanilhaGrade.test.tsx
git commit -m "feat: planilha da grade com teclado, células indisponíveis e totais"
```

---

### Task 8: Sanfona da grade (dois eixos, < 900 px) e lista de um eixo

**Files:**
- Create: `src/componentes/grade/SanfonaGrade.tsx`
- Test: `src/componentes/grade/SanfonaGrade.test.tsx`
- Create: `src/componentes/grade/ListaUmEixo.tsx`
- Test: `src/componentes/grade/ListaUmEixo.test.tsx`

**Interfaces:**
- Consumes: `chaveCelula`; `definirQuantidade`, `totalDaColuna`, `Quantidades` e `VisaoGrade` (Tarefa 1); `ControleQuantidade` (Tarefa 6).
- Produces: os componentes `SanfonaGrade({ visao, quantidades, refDestacada, aoMudar })` e `ListaUmEixo({ visao, quantidades, refDestacada, aoMudar })`, com as mesmas props.

**Regras** (spec §8.5 e Decisão 9):
- **Sanfona:**
  - uma faixa por valor secundário, com amostra, nome e total ("20 un." ou "—");
  - o botão da faixa tem `aria-label` "Preto, 20 un." ou "Preto, sem itens", porque o jsdom junta os `<span>` sem espaço e o nome calculado ficaria diferente do navegador;
  - painel com `hidden` quando fechado; o `aria-controls` aponta para ele;
  - uma faixa aberta por vez; a regra de qual abre é a da Decisão 9;
  - nas linhas indisponíveis, o rótulo fica em `text-cinza` com o texto "indisponível", sem controles e sem `opacity` (para não perder contraste).
- **Lista de um eixo:**
  - uma linha por valor, com rótulo e "medida · Ref. X" (só o que existir);
  - o `ControleQuantidade` usa o rótulo do valor como nome ("Nº 08", "10"").

- [ ] **Step 1: Escrever os testes (falhando)**

`src/componentes/grade/SanfonaGrade.test.tsx`:
```tsx
// @vitest-environment jsdom
import { fireEvent, render, screen, within } from '@testing-library/react';
import { useState } from 'react';
import { describe, expect, it } from 'vitest';
import { conteudoExemplo, gradeTamanhoCor, produtoExemplo } from '@/lib/conteudo/exemplo';
import type { Quantidades } from '@/lib/grade/quantidades';
import { visaoDaGrade } from '@/lib/grade/visao';
import { SanfonaGrade } from './SanfonaGrade';

// Nº 02, 03 e 04 × Preto e Azul; "Nº 02, Azul" é indisponível.
const visao = visaoDaGrade(produtoExemplo({ grade: gradeTamanhoCor() }), conteudoExemplo().cores);

function Sanfona({ inicial = {}, refDestacada = null }: { inicial?: Quantidades; refDestacada?: string | null }) {
  const [quantidades, setQuantidades] = useState(inicial);
  return <SanfonaGrade visao={visao} quantidades={quantidades} refDestacada={refDestacada} aoMudar={setQuantidades} />;
}

const faixa = (cor: 'Preto' | 'Azul') => screen.getByRole('button', { name: new RegExp(`^${cor},`) });
const painel = (cor: 'Preto' | 'Azul') => document.getElementById(faixa(cor).getAttribute('aria-controls')!)!;

describe('SanfonaGrade', () => {
  it('uma faixa por cor com o total ("—" sem itens); abre a primeira faixa com itens', () => {
    render(<Sanfona inicial={{ 'n-03|azul': 5, 'n-04|azul': 15 }} />);
    expect(faixa('Preto')).toHaveAccessibleName('Preto, sem itens');
    expect(faixa('Preto')).toHaveAttribute('aria-expanded', 'false');
    expect(faixa('Azul')).toHaveAccessibleName('Azul, 20 un.');
    expect(faixa('Azul')).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getByRole('textbox', { name: 'Nº 03, Azul' })).toHaveValue('5');
    expect(screen.queryByRole('textbox', { name: 'Nº 03, Preto' })).toBeNull();
  });

  it('sem itens, abre a primeira faixa', () => {
    render(<Sanfona />);
    expect(faixa('Preto')).toHaveAttribute('aria-expanded', 'true');
    expect(faixa('Azul')).toHaveAttribute('aria-expanded', 'false');
  });

  it('tocar numa faixa abre essa e fecha a outra; tocar de novo fecha', () => {
    render(<Sanfona />);
    fireEvent.click(faixa('Azul'));
    expect(faixa('Azul')).toHaveAttribute('aria-expanded', 'true');
    expect(faixa('Preto')).toHaveAttribute('aria-expanded', 'false');
    fireEvent.click(faixa('Azul'));
    expect(faixa('Azul')).toHaveAttribute('aria-expanded', 'false');
    expect(screen.queryAllByRole('textbox')).toHaveLength(0);
  });

  it('os botões de 44 px somam e subtraem, e o total da faixa acompanha', () => {
    render(<Sanfona />);
    fireEvent.click(screen.getByRole('button', { name: 'Aumentar Nº 03, Preto' }));
    fireEvent.click(screen.getByRole('button', { name: 'Aumentar Nº 03, Preto' }));
    expect(faixa('Preto')).toHaveAccessibleName('Preto, 2 un.');
    fireEvent.change(screen.getByRole('textbox', { name: 'Nº 04, Preto' }), { target: { value: '10' } });
    expect(faixa('Preto')).toHaveAccessibleName('Preto, 12 un.');
  });

  it('a combinação indisponível aparece com o texto "indisponível", sem controles', () => {
    render(<Sanfona />);
    fireEvent.click(faixa('Azul'));
    const linha = within(painel('Azul')).getByText('Nº 02').closest('li')!;
    expect(within(linha).getByText('indisponível')).toBeInTheDocument();
    expect(within(linha).queryByRole('textbox')).toBeNull();
    expect(screen.getByRole('textbox', { name: 'Nº 03, Azul' })).toBeInTheDocument();
  });

  it('a faixa em que o lojista mexeu não fecha quando o total dela volta a zero', () => {
    render(<Sanfona inicial={{ 'n-03|preto': 1, 'n-04|azul': 2 }} />);
    expect(faixa('Preto')).toHaveAttribute('aria-expanded', 'true');
    fireEvent.click(screen.getByRole('button', { name: 'Diminuir Nº 03, Preto' }));
    expect(faixa('Preto')).toHaveAccessibleName('Preto, sem itens');
    expect(faixa('Preto')).toHaveAttribute('aria-expanded', 'true');
    expect(faixa('Azul')).toHaveAttribute('aria-expanded', 'false');
  });

  it('destaca a linha da referência pedida dentro da faixa aberta', () => {
    render(<Sanfona refDestacada="1595" />);
    const destacadas = painel('Preto').querySelectorAll('li[aria-current="true"]');
    expect(destacadas).toHaveLength(1);
    expect(destacadas[0]).toHaveTextContent('Nº 04');
  });
});
```

`src/componentes/grade/ListaUmEixo.test.tsx`:
```tsx
// @vitest-environment jsdom
import { fireEvent, render, screen, within } from '@testing-library/react';
import { useState } from 'react';
import { describe, expect, it } from 'vitest';
import { conteudoExemplo, gradeTamanhoCor, produtoExemplo } from '@/lib/conteudo/exemplo';
import type { Quantidades } from '@/lib/grade/quantidades';
import { visaoDaGrade } from '@/lib/grade/visao';
import { ListaUmEixo } from './ListaUmEixo';

const grade = gradeTamanhoCor();
grade.secundario = null;
grade.indisponiveis = [];
grade.principal!.valores[2] = { id: 'n-04', rotulo: 'Nº 04' }; // sem medida e sem ref
const visao = visaoDaGrade(produtoExemplo({ grade }), conteudoExemplo().cores);

function Lista({ refDestacada = null }: { refDestacada?: string | null }) {
  const [quantidades, setQuantidades] = useState<Quantidades>({});
  return (
    <>
      <ListaUmEixo visao={visao} quantidades={quantidades} refDestacada={refDestacada} aoMudar={setQuantidades} />
      <output>{JSON.stringify(quantidades)}</output>
    </>
  );
}

describe('ListaUmEixo', () => {
  it('lista os valores com medida e ref, com um controle por valor', () => {
    render(<Lista />);
    const lista = screen.getByRole('list', { name: 'Tamanho' });
    const itens = within(lista).getAllByRole('listitem');
    expect(itens).toHaveLength(3);
    expect(itens[0]).toHaveTextContent('Nº 02');
    expect(itens[0]).toHaveTextContent('1,5 × 33 cm · Ref. 1593');
    expect(itens[2].textContent).not.toContain('Ref.');
    fireEvent.change(screen.getByRole('textbox', { name: 'Nº 03' }), { target: { value: '4' } });
    fireEvent.click(screen.getByRole('button', { name: 'Aumentar Nº 04' }));
    expect(screen.getByRole('status')).toHaveTextContent('{"n-03":4,"n-04":1}');
  });

  it('destaca o valor da referência pedida', () => {
    render(<Lista refDestacada="1593" />);
    const itens = within(screen.getByRole('list', { name: 'Tamanho' })).getAllByRole('listitem');
    expect(itens[0]).toHaveAttribute('aria-current', 'true');
    expect(itens.filter((li) => li.hasAttribute('aria-current'))).toHaveLength(1);
  });
});
```

- [ ] **Step 2: Rodar e ver falhar**

Run: `npm test -- src/componentes/grade/SanfonaGrade src/componentes/grade/ListaUmEixo`
Expected: FAIL nos dois arquivos, porque os módulos ainda não existem.

- [ ] **Step 3: Implementar a sanfona**

`src/componentes/grade/SanfonaGrade.tsx`:
```tsx
'use client';

import { useId, useState } from 'react';
import { chaveCelula } from '@/lib/grade/celulas';
import { definirQuantidade, totalDaColuna, type Quantidades } from '@/lib/grade/quantidades';
import type { VisaoGrade } from '@/lib/grade/visao';
import { ControleQuantidade } from './ControleQuantidade';

type Props = {
  visao: VisaoGrade;
  quantidades: Quantidades;
  refDestacada: string | null;
  aoMudar: (quantidades: Quantidades) => void;
};

/** Sanfona da grade com dois eixos (spec §8.5, tela < 900 px): uma faixa por valor secundário. */
export function SanfonaGrade({ visao, quantidades, refDestacada, aoMudar }: Props) {
  const id = useId();
  // undefined: o lojista ainda não mexeu em nenhuma faixa. Fica aberta a primeira com itens, ou a primeira de todas.
  const [escolhida, setEscolhida] = useState<string | null | undefined>(undefined);
  const { principal, secundario } = visao;
  if (!principal || !secundario) return null;
  const validas = new Set(visao.celulas);
  const automatica = secundario.valores.find((s) => totalDaColuna(visao, quantidades, s.id) > 0)?.id ?? secundario.valores[0].id;
  const aberta = escolhida === undefined ? automatica : escolhida;

  return (
    <ul aria-label={secundario.nome} className="grid gap-2">
      {secundario.valores.map((s) => {
        const total = totalDaColuna(visao, quantidades, s.id);
        const estaAberta = aberta === s.id;
        const painel = `${id}-faixa-${s.id}`;
        return (
          <li key={s.id} className={`border bg-white/80 ${estaAberta ? 'border-marinho' : 'border-borda'}`}>
            <h3>
              <button
                type="button"
                aria-label={`${s.rotulo}, ${total > 0 ? `${total} un.` : 'sem itens'}`}
                aria-expanded={estaAberta}
                aria-controls={painel}
                onClick={() => setEscolhida(estaAberta ? null : s.id)}
                className="flex min-h-12 w-full items-center gap-3 px-3 text-left"
              >
                {s.hex && <span aria-hidden="true" className="size-4 shrink-0 ring-1 ring-black/15" style={{ backgroundColor: s.hex }} />}
                <span className="min-w-0 flex-1 text-sm font-bold uppercase text-marinho [font-stretch:80%]">{s.rotulo}</span>
                <span className={`font-mono text-xs uppercase ${total > 0 ? 'font-semibold text-caramelo-acao' : 'text-cinza'}`}>
                  {total > 0 ? `${total} un.` : '—'}
                </span>
                <span aria-hidden="true" className="text-marinho">
                  {estaAberta ? '▴' : '▾'}
                </span>
              </button>
            </h3>
            {/* Mexer dentro da faixa fixa a escolha: ela não fecha sozinha se o total dela voltar a zero. */}
            <div id={painel} hidden={!estaAberta} onFocus={() => setEscolhida(s.id)} onClick={() => setEscolhida(s.id)}>
              <ul className="border-t border-borda">
                {principal.valores.map((p) => {
                  const chave = chaveCelula(p.id, s.id);
                  const disponivel = validas.has(chave);
                  const destacada = refDestacada !== null && p.ref === refDestacada;
                  return (
                    <li
                      key={p.id}
                      aria-current={destacada ? 'true' : undefined}
                      className={`flex items-center gap-3 border-b border-borda px-3 py-1.5 last:border-b-0 ${
                        destacada ? 'bg-caramelo-claro' : disponivel ? '' : 'hachura'
                      }`}
                    >
                      <span className="min-w-0 flex-1">
                        <span className={`block text-sm font-bold ${disponivel ? 'text-marinho' : 'text-cinza'}`}>{p.rotulo}</span>
                        {p.medida && <span className="block font-mono text-[11px] text-cinza [overflow-wrap:anywhere]">{p.medida}</span>}
                      </span>
                      {disponivel ? (
                        <ControleQuantidade
                          rotulo={`${p.rotulo}, ${s.rotulo}`}
                          valor={quantidades[chave] ?? 0}
                          aoMudar={(n) => aoMudar(definirQuantidade(quantidades, chave, n))}
                        />
                      ) : (
                        <span className="font-mono text-xs uppercase text-cinza">indisponível</span>
                      )}
                    </li>
                  );
                })}
              </ul>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
```

- [ ] **Step 4: Implementar a lista de um eixo**

`src/componentes/grade/ListaUmEixo.tsx`:
```tsx
import { chaveCelula } from '@/lib/grade/celulas';
import { definirQuantidade, type Quantidades } from '@/lib/grade/quantidades';
import type { VisaoGrade } from '@/lib/grade/visao';
import { ControleQuantidade } from './ControleQuantidade';

type Props = {
  visao: VisaoGrade;
  quantidades: Quantidades;
  refDestacada: string | null;
  aoMudar: (quantidades: Quantidades) => void;
};

/** Grade com um eixo (spec §8.5): lista de valores com rótulo, medida, ref e "− campo +". */
export function ListaUmEixo({ visao, quantidades, refDestacada, aoMudar }: Props) {
  const { principal } = visao;
  if (!principal) return null;
  return (
    <ul aria-label={principal.nome} className="border-t-2 border-marinho">
      {principal.valores.map((p) => {
        const chave = chaveCelula(p.id, null);
        const destacada = refDestacada !== null && p.ref === refDestacada;
        const detalhes = [p.medida, p.ref ? `Ref. ${p.ref}` : null].filter(Boolean).join(' · ');
        return (
          <li
            key={p.id}
            aria-current={destacada ? 'true' : undefined}
            className={`flex items-center gap-3 border-b border-borda px-3 py-1.5 ${destacada ? 'bg-caramelo-claro' : ''}`}
          >
            <span className="min-w-0 flex-1">
              <span className="block text-sm font-bold text-marinho">{p.rotulo}</span>
              {detalhes && <span className="block font-mono text-[11px] text-cinza [overflow-wrap:anywhere]">{detalhes}</span>}
            </span>
            <ControleQuantidade
              rotulo={p.rotulo}
              valor={quantidades[chave] ?? 0}
              aoMudar={(n) => aoMudar(definirQuantidade(quantidades, chave, n))}
            />
          </li>
        );
      })}
    </ul>
  );
}
```

- [ ] **Step 5: Rodar os testes e a checagem de tipos**

Run: `npm test && npm run typecheck`
Expected: 288 testes passando (+9), sem erros de tipo.

- [ ] **Step 6: Commit**

```bash
git add src/componentes/grade/
git commit -m "feat: sanfona da grade por cor e lista de um eixo"
```

---

### Task 9: Grade de pedido (estado, botão principal, troca de layout, "Preencher linha" e "Limpar")

**Files:**
- Create: `src/componentes/grade/BarraGrade.tsx`
- Create: `src/componentes/grade/GradePedido.tsx`
- Test: `src/componentes/grade/GradePedido.test.tsx`

**Interfaces:**
- Consumes:
  - `usePedido`, `usePedidoPersistente`, `useMidia`, `ControleQuantidade`, `DialogoConfirmacao` e `definirLarguraDaJanela` (Tarefa 6);
  - `PlanilhaGrade` (Tarefa 7); `SanfonaGrade` e `ListaUmEixo` (Tarefa 8);
  - `apenasValidas`, `definirQuantidade`, `mesmasQuantidades`, `preencherLinha`, `totalDe` e `VisaoGrade` (Tarefa 1);
  - `armazemPedido`, `itemDoPedido` e `salvarItem` (Tarefa 3).
- Produces:
  - `MIDIA_PLANILHA = '(min-width: 900px)'`;
  - `type AvisoGrade = 'adicionado' | 'removido' | null`;
  - `BarraGrade({ total, rotuloBotao, desabilitado, aoConfirmar, aviso, persistente })`;
  - o componente cliente `GradePedido({ visao, refDestacada })`.

**Regras** (spec §8.5 e Decisões 7 e 10):
- O estado `rascunho` começa em `null` e a grade mostra as quantidades salvas. Só as células válidas contam, via `apenasValidas`.
- Ao editar, o rascunho passa a valer e o aviso some.
- O botão principal grava com `salvarItem` (com total 0, remove o item), volta o rascunho a `null` e mostra o aviso.
- "Preencher linha" usa a quantidade da célula selecionada (0, se vazia).
- O "Limpar" do diálogo zera só o rascunho.
- Sem `localStorage`, a barra mostra "O pedido não será salvo se você fechar a página.".

- [ ] **Step 1: Escrever o teste (falhando)**

`src/componentes/grade/GradePedido.test.tsx`:
```tsx
// @vitest-environment jsdom
import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { definirLarguraDaJanela } from '@/componentes/comum/teste-janela';
import { conteudoExemplo } from '@/lib/conteudo/exemplo';
import { visaoDaGrade } from '@/lib/grade/visao';
import { armazemPedido } from '@/lib/pedido/armazem';
import { salvarItem } from '@/lib/pedido/pedido';
import { GradePedido } from './GradePedido';

const { cores, produtos } = conteudoExemplo();
const cinto = visaoDaGrade(produtos.find((p) => p.id === 'cinto-teste')!, cores);
// Nº 02, 03 e 04 × Preto e Azul; "Nº 02, Azul" é indisponível.
const coleira = visaoDaGrade(produtos.find((p) => p.id === 'coleira-teste')!, cores);

const botao = (nome: string | RegExp) => screen.getByRole('button', { name: nome });
const campo = (nome: string) => screen.getByRole('textbox', { name: nome });
const digitar = (nome: string, valor: string) => fireEvent.change(campo(nome), { target: { value: valor } });
const noPedido = () => armazemPedido.obter().itens;

describe('GradePedido', () => {
  beforeEach(() => {
    localStorage.clear();
    armazemPedido.esquecer();
    definirLarguraDaJanela(1024);
  });
  afterEach(() => vi.restoreAllMocks());

  it('sem eixos: "Quantidade" com − campo +, e o botão só habilita com total maior que 0', () => {
    render(<GradePedido visao={cinto} refDestacada={null} />);
    expect(botao('Adicionar ao pedido')).toBeDisabled();
    expect(screen.queryByRole('button', { name: 'Limpar' })).toBeNull();
    digitar('Quantidade', '6');
    expect(botao('Adicionar ao pedido (6 un.)')).toBeEnabled();
    expect(screen.getByText('6 un.')).toBeInTheDocument();
  });

  it('adicionar grava no pedido, avisa "Adicionado ✓ · Ver pedido" e o botão vira "Atualizar pedido"', () => {
    render(<GradePedido visao={cinto} refDestacada={null} />);
    digitar('Quantidade', '6');
    fireEvent.click(botao('Adicionar ao pedido (6 un.)'));
    expect(noPedido()).toEqual([{ produtoId: 'cinto-teste', nome: 'Cinto Teste', quantidades: { _: 6 } }]);
    const aviso = screen.getByRole('status');
    expect(aviso).toHaveTextContent('Adicionado ✓');
    expect(within(aviso).getByRole('link', { name: 'Ver pedido' })).toHaveAttribute('href', '/pedido');
    expect(botao('Atualizar pedido')).toBeDisabled();
    digitar('Quantidade', '8');
    expect(screen.getByRole('status')).toHaveTextContent('');
    fireEvent.click(botao('Atualizar pedido'));
    expect(noPedido()[0].quantidades).toEqual({ _: 8 });
  });

  it('começa pelo que está no pedido; zerar vira "Remover do pedido"', () => {
    armazemPedido.atualizar((p) => salvarItem(p, { produtoId: 'cinto-teste', nome: 'Cinto Teste', quantidades: { _: 6 } }));
    render(<GradePedido visao={cinto} refDestacada={null} />);
    expect(campo('Quantidade')).toHaveValue('6');
    expect(botao('Atualizar pedido')).toBeDisabled();
    digitar('Quantidade', '0');
    fireEvent.click(botao('Remover do pedido'));
    expect(noPedido()).toEqual([]);
    expect(screen.getByRole('status')).toHaveTextContent('Removido do pedido');
    expect(botao('Adicionar ao pedido')).toBeDisabled();
  });

  it('ignora células do pedido que a grade não tem mais', () => {
    armazemPedido.atualizar((p) =>
      salvarItem(p, { produtoId: 'coleira-teste', nome: 'Coleira Teste', quantidades: { 'n-03|azul': 10, 'n-02|azul': 3 } }),
    );
    render(<GradePedido visao={coleira} refDestacada={null} />);
    expect(campo('Nº 03, Azul')).toHaveValue('10');
    expect(screen.getByText('10 un.')).toBeInTheDocument();
  });

  it('dois eixos: planilha a partir de 900 px e sanfona abaixo, sem perder o que foi digitado', () => {
    render(<GradePedido visao={coleira} refDestacada={null} />);
    expect(screen.getByRole('table', { name: 'Planilha: Tamanho × Cor' })).toBeInTheDocument();
    digitar('Nº 03, Azul', '10');
    act(() => definirLarguraDaJanela(600));
    expect(screen.queryByRole('table')).toBeNull();
    expect(screen.getByRole('button', { name: 'Azul, 10 un.' })).toHaveAttribute('aria-expanded', 'true');
    expect(campo('Nº 03, Azul')).toHaveValue('10');
    fireEvent.click(screen.getByRole('button', { name: 'Preto, sem itens' }));
    digitar('Nº 04, Preto', '2');
    act(() => definirLarguraDaJanela(1280));
    expect(campo('Nº 03, Azul')).toHaveValue('10');
    expect(campo('Nº 04, Preto')).toHaveValue('2');
    expect(botao('Adicionar ao pedido (12 un.)')).toBeEnabled();
    expect(noPedido()).toEqual([]);
  });

  it('"Preencher linha" copia a célula selecionada para a linha; só existe na planilha', () => {
    render(<GradePedido visao={coleira} refDestacada={null} />);
    expect(botao('Preencher linha')).toBeDisabled();
    fireEvent.focus(campo('Nº 03, Preto'));
    digitar('Nº 03, Preto', '5');
    fireEvent.click(botao('Preencher linha'));
    expect(campo('Nº 03, Azul')).toHaveValue('5');
    expect(botao('Adicionar ao pedido (10 un.)')).toBeEnabled();
    act(() => definirLarguraDaJanela(600));
    expect(screen.queryByRole('button', { name: 'Preencher linha' })).toBeNull();
  });

  it('"Limpar" pede confirmação e zera só a grade, não o pedido', () => {
    armazemPedido.atualizar((p) => salvarItem(p, { produtoId: 'coleira-teste', nome: 'Coleira Teste', quantidades: { 'n-03|azul': 4 } }));
    render(<GradePedido visao={coleira} refDestacada={null} />);
    fireEvent.click(botao('Limpar'));
    const dialogo = screen.getByRole('dialog', { name: 'Limpar a grade?' });
    fireEvent.click(within(dialogo).getByRole('button', { name: 'Limpar' }));
    expect(dialogo).not.toHaveAttribute('open');
    expect(campo('Nº 03, Azul')).toHaveValue('');
    expect(botao('Limpar')).toBeDisabled();
    expect(noPedido()).toHaveLength(1);
    expect(botao('Remover do pedido')).toBeEnabled();
  });

  it('sem localStorage, avisa que o pedido não será salvo', () => {
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('cheio', 'QuotaExceededError');
    });
    render(<GradePedido visao={cinto} refDestacada={null} />);
    expect(screen.queryByText('O pedido não será salvo se você fechar a página.')).toBeNull();
    digitar('Quantidade', '2');
    fireEvent.click(botao('Adicionar ao pedido (2 un.)'));
    expect(screen.getByText('O pedido não será salvo se você fechar a página.')).toBeInTheDocument();
    expect(noPedido()).toHaveLength(1);
  });
});
```

- [ ] **Step 2: Rodar e ver falhar**

Run: `npm test -- src/componentes/grade/GradePedido`
Expected: FAIL (`Failed to resolve import "./GradePedido"`).

- [ ] **Step 3: Implementar a barra**

`src/componentes/grade/BarraGrade.tsx`:
```tsx
import Link from 'next/link';

export type AvisoGrade = 'adicionado' | 'removido' | null;

type Props = {
  total: number;
  rotuloBotao: string;
  desabilitado: boolean;
  aoConfirmar: () => void;
  aviso: AvisoGrade;
  persistente: boolean;
};

/** Rodapé fixo da grade (spec §8.5): total sempre visível, o botão principal e o aviso depois de gravar. */
export function BarraGrade({ total, rotuloBotao, desabilitado, aoConfirmar, aviso, persistente }: Props) {
  return (
    <div className="sticky bottom-0 z-20 -mx-4 mt-4 border-t-2 border-marinho bg-concreto px-4 py-3 sm:-mx-6 sm:px-6">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <p aria-live="polite" className="font-mono text-[11px] uppercase text-cinza">
          Total desta grade: <strong className="texto-secao font-sans text-2xl text-marinho">{total} un.</strong>
        </p>
        <button
          type="button"
          onClick={aoConfirmar}
          disabled={desabilitado}
          className="ml-auto min-h-12 bg-caramelo-acao px-5 text-sm font-extrabold uppercase tracking-wide text-white [font-stretch:80%] hover:bg-caramelo-acao/90 disabled:cursor-not-allowed disabled:bg-cinza"
        >
          {rotuloBotao}
        </button>
      </div>
      <p role="status" className="text-sm">
        {aviso && (
          <span className="mt-1 inline-flex flex-wrap items-center gap-x-2">
            {aviso === 'adicionado' ? 'Adicionado ✓' : 'Removido do pedido'}
            <span aria-hidden="true">·</span>
            <Link href="/pedido" className="inline-flex min-h-11 items-center font-semibold text-marinho underline">
              Ver pedido
            </Link>
          </span>
        )}
      </p>
      {!persistente && <p className="mt-1 text-xs text-caramelo-acao">O pedido não será salvo se você fechar a página.</p>}
    </div>
  );
}
```

- [ ] **Step 4: Implementar a grade de pedido**

`src/componentes/grade/GradePedido.tsx`:
```tsx
'use client';

import { useMemo, useState } from 'react';
import { DialogoConfirmacao } from '@/componentes/comum/DialogoConfirmacao';
import { usePedido, usePedidoPersistente } from '@/componentes/pedido/usePedido';
import { CHAVE_SEM_EIXOS } from '@/lib/grade/celulas';
import { apenasValidas, definirQuantidade, mesmasQuantidades, preencherLinha, totalDe, type Quantidades } from '@/lib/grade/quantidades';
import type { VisaoGrade } from '@/lib/grade/visao';
import { armazemPedido } from '@/lib/pedido/armazem';
import { itemDoPedido, salvarItem } from '@/lib/pedido/pedido';
import { BarraGrade, type AvisoGrade } from './BarraGrade';
import { ControleQuantidade } from './ControleQuantidade';
import { ListaUmEixo } from './ListaUmEixo';
import { PlanilhaGrade } from './PlanilhaGrade';
import { SanfonaGrade } from './SanfonaGrade';
import { useMidia } from './useMidia';

/** A planilha só cabe a partir de 900 px (spec §8.5); abaixo disso, a sanfona. */
export const MIDIA_PLANILHA = '(min-width: 900px)';

const ACAO =
  'min-h-11 border border-marinho bg-white/70 px-4 font-mono text-xs uppercase text-marinho hover:bg-white disabled:cursor-not-allowed disabled:border-borda disabled:text-cinza';

type Props = { visao: VisaoGrade; refDestacada: string | null };

/** Grade de pedido (spec §8.5): estado local que começa pelo pedido e só grava no botão principal. */
export function GradePedido({ visao, refDestacada }: Props) {
  const pedido = usePedido();
  const persistente = usePedidoPersistente();
  const planilha = useMidia(MIDIA_PLANILHA);
  const item = itemDoPedido(pedido, visao.produtoId);
  const salvas = useMemo(() => apenasValidas(item?.quantidades ?? {}, visao.celulas), [item, visao.celulas]);
  // null: a grade mostra o que está no pedido. Ao editar, vale o rascunho, até o botão principal gravar.
  const [rascunho, setRascunho] = useState<Quantidades | null>(null);
  const [aviso, setAviso] = useState<AvisoGrade>(null);
  const [selecionada, setSelecionada] = useState<string | null>(null);
  const [confirmandoLimpar, setConfirmandoLimpar] = useState(false);

  const quantidades = rascunho ?? salvas;
  const total = totalDe(quantidades);

  function mudar(proximas: Quantidades) {
    setRascunho(proximas);
    setAviso(null);
  }

  function gravar() {
    armazemPedido.atualizar((p) => salvarItem(p, { produtoId: visao.produtoId, nome: visao.nome, quantidades }));
    setRascunho(null);
    setAviso(total > 0 ? 'adicionado' : 'removido');
  }

  function preencher() {
    if (!selecionada) return;
    const [principalId] = selecionada.split('|');
    mudar(preencherLinha(visao, quantidades, principalId, quantidades[selecionada] ?? 0));
  }

  let botao: { rotulo: string; desabilitado: boolean };
  if (!item) botao = { rotulo: total > 0 ? `Adicionar ao pedido (${total} un.)` : 'Adicionar ao pedido', desabilitado: total === 0 };
  else if (total === 0) botao = { rotulo: 'Remover do pedido', desabilitado: false };
  else botao = { rotulo: 'Atualizar pedido', desabilitado: mesmasQuantidades(quantidades, salvas) };

  const forma = { visao, quantidades, refDestacada, aoMudar: mudar };

  return (
    <div>
      {visao.forma !== 'sem-eixos' && (
        <div className="mb-3 flex flex-wrap justify-end gap-2">
          {visao.forma === 'dois-eixos' && planilha && (
            <button type="button" onClick={preencher} disabled={!selecionada} className={ACAO}>
              Preencher linha
            </button>
          )}
          <button type="button" onClick={() => setConfirmandoLimpar(true)} disabled={total === 0} className={ACAO}>
            Limpar
          </button>
        </div>
      )}
      {visao.forma === 'sem-eixos' && (
        <div className="flex flex-wrap items-center gap-4">
          <span aria-hidden="true" className="font-mono text-xs uppercase text-cinza">
            Quantidade
          </span>
          <ControleQuantidade
            rotulo="Quantidade"
            valor={quantidades[CHAVE_SEM_EIXOS] ?? 0}
            aoMudar={(n) => mudar(definirQuantidade(quantidades, CHAVE_SEM_EIXOS, n))}
          />
        </div>
      )}
      {visao.forma === 'um-eixo' && <ListaUmEixo {...forma} />}
      {visao.forma === 'dois-eixos' &&
        (planilha ? <PlanilhaGrade {...forma} aoSelecionar={setSelecionada} /> : <SanfonaGrade {...forma} />)}
      <BarraGrade
        total={total}
        rotuloBotao={botao.rotulo}
        desabilitado={botao.desabilitado}
        aoConfirmar={gravar}
        aviso={aviso}
        persistente={persistente}
      />
      <DialogoConfirmacao
        aberto={confirmandoLimpar}
        titulo="Limpar a grade?"
        confirmar="Limpar"
        aoConfirmar={() => {
          mudar({});
          setConfirmandoLimpar(false);
        }}
        aoFechar={() => setConfirmandoLimpar(false)}
      >
        <p>Todas as quantidades desta grade voltam a zero. O pedido só muda quando você clicar no botão abaixo da grade.</p>
      </DialogoConfirmacao>
    </div>
  );
}
```

- [ ] **Step 5: Rodar os testes e a checagem de tipos**

Run: `npm test && npm run typecheck`
Expected: 296 testes passando (+8), sem erros de tipo.

- [ ] **Step 6: Commit**

```bash
git add src/componentes/grade/
git commit -m "feat: grade de pedido com botão principal, troca de layout, preencher linha e limpar"
```

---

### Task 10: Grade de pedido na página de produto, com `?ref=`

**Files:**
- Create: `src/componentes/grade/GradePedidoComRef.tsx`
- Modify: `src/componentes/produto/SecaoGrade.tsx` (arquivo inteiro)
- Modify: `src/componentes/produto/SecaoGrade.test.tsx` (arquivo inteiro)
- Modify: `src/app/p/[id]/page.tsx`
- Modify: `e2e/produto.spec.ts`
- Modify: `e2e/celular.spec.ts`

**Interfaces:**
- Consumes: `GradePedido` (Tarefa 9); `visaoDaGrade` (Tarefa 1); `useSearchParams` de `next/navigation`.
- Produces:
  - o componente cliente `GradePedidoComRef({ visao })`;
  - `SecaoGrade({ produto, cores })`, sem a prop `whatsapp`.

**Regras** (spec §8.4 e Decisões 3 e 11):
- A `SecaoGrade` continua sendo a âncora `#grade`, com o título "Grade de pedido".
- `<Suspense fallback={<GradePedido visao={visao} refDestacada={null} />}>` envolve o `GradePedidoComRef`, como na `TabelaMedidasComRef`. Leia antes `node_modules/next/dist/docs/01-app/03-api-reference/04-functions/use-search-params.md`.
- Uma ref que não está no eixo principal (ou com caracteres estranhos) não destaca nada.
- O link "Falar no WhatsApp →" sai.

- [ ] **Step 1: Escrever o teste (falhando)**

`src/componentes/produto/SecaoGrade.test.tsx` (arquivo inteiro):
```tsx
// @vitest-environment jsdom
import { render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { definirLarguraDaJanela } from '@/componentes/comum/teste-janela';
import { conteudoExemplo } from '@/lib/conteudo/exemplo';
import { armazemPedido } from '@/lib/pedido/armazem';
import { SecaoGrade } from './SecaoGrade';

vi.mock('next/navigation', () => ({ useSearchParams: () => new URLSearchParams(window.location.search) }));

const { cores, produtos } = conteudoExemplo();
const coleira = produtos.find((p) => p.id === 'coleira-teste')!;
const cinto = produtos.find((p) => p.id === 'cinto-teste')!;
const linhaDe = (rotulo: string) => screen.getByRole('rowheader', { name: rotulo }).closest('tr')!;

describe('SecaoGrade', () => {
  beforeEach(() => {
    localStorage.clear();
    armazemPedido.esquecer();
    definirLarguraDaJanela(1024);
  });
  afterEach(() => window.history.replaceState(null, '', '/'));

  it('é a âncora #grade com a grade de pedido, sem o link provisório do WhatsApp', () => {
    render(<SecaoGrade produto={coleira} cores={cores} />);
    const secao = screen.getByRole('region', { name: 'Grade de pedido' });
    expect(secao).toHaveAttribute('id', 'grade');
    expect(within(secao).getByRole('table', { name: 'Planilha: Tamanho × Cor' })).toBeInTheDocument();
    expect(within(secao).getByRole('button', { name: 'Adicionar ao pedido' })).toBeDisabled();
    expect(within(secao).queryByRole('link', { name: /WhatsApp/ })).toBeNull();
  });

  it('produto sem grade continua com a âncora e mostra o controle "Quantidade"', () => {
    render(<SecaoGrade produto={cinto} cores={cores} />);
    const secao = screen.getByRole('region', { name: 'Grade de pedido' });
    expect(secao).toHaveAttribute('id', 'grade');
    expect(within(secao).getByRole('textbox', { name: 'Quantidade' })).toHaveValue('0');
  });

  it('?ref= destaca a linha da grade', () => {
    window.history.replaceState(null, '', '/p/coleira-teste?ref=1594');
    render(<SecaoGrade produto={coleira} cores={cores} />);
    expect(linhaDe('Nº 03')).toHaveAttribute('aria-current', 'true');
    expect(document.querySelectorAll('[aria-current="true"]')).toHaveLength(1);
  });

  it('?ref= desconhecida ou com caracteres estranhos não destaca nada', () => {
    window.history.replaceState(null, '', '/p/coleira-teste?ref=%22%5D%3Cb%3E');
    render(<SecaoGrade produto={coleira} cores={cores} />);
    expect(document.querySelectorAll('[aria-current]')).toHaveLength(0);
  });
});
```

- [ ] **Step 2: Rodar e ver falhar**

Run: `npm test -- src/componentes/produto/SecaoGrade`
Expected: FAIL. A seção ainda mostra o resumo das variações e o link do WhatsApp, sem planilha e sem o controle "Quantidade".

- [ ] **Step 3: Implementar o `?ref=` e a nova seção**

`src/componentes/grade/GradePedidoComRef.tsx`:
```tsx
'use client';

import { useSearchParams } from 'next/navigation';
import type { VisaoGrade } from '@/lib/grade/visao';
import { GradePedido } from './GradePedido';

/**
 * Lê `?ref=` (vindo da busca) e destaca a linha da grade (spec §8.4). Fica dentro de um <Suspense> cujo fallback é
 * a própria grade sem destaque: assim ela continua no HTML estático. Não rola a página: a tabela de medidas já rola.
 */
export function GradePedidoComRef({ visao }: { visao: VisaoGrade }) {
  const ref = useSearchParams().get('ref');
  const existe = ref !== null && (visao.principal?.valores.some((v) => v.ref === ref) ?? false);
  return <GradePedido visao={visao} refDestacada={existe ? ref : null} />;
}
```

`src/componentes/produto/SecaoGrade.tsx` (arquivo inteiro):
```tsx
import { Suspense } from 'react';
import { GradePedido } from '@/componentes/grade/GradePedido';
import { GradePedidoComRef } from '@/componentes/grade/GradePedidoComRef';
import type { Cor, Produto } from '@/lib/conteudo/esquemas';
import { visaoDaGrade } from '@/lib/grade/visao';

type Props = { produto: Produto; cores: Cor[] };

/** Grade de pedido do produto (spec §8.5). É a âncora #grade dos cartões. */
export function SecaoGrade({ produto, cores }: Props) {
  const visao = visaoDaGrade(produto, cores);
  return (
    <section id="grade" aria-labelledby="grade-titulo" className="scroll-mt-20 border-t-2 border-marinho bg-cartao p-4 sm:p-6">
      <h2 id="grade-titulo" className="texto-secao text-2xl text-marinho">
        Grade de pedido
      </h2>
      <div className="mt-4">
        <Suspense fallback={<GradePedido visao={visao} refDestacada={null} />}>
          <GradePedidoComRef visao={visao} />
        </Suspense>
      </div>
    </section>
  );
}
```

Em `src/app/p/[id]/page.tsx`, troque
```tsx
        <SecaoGrade produto={produto} cores={conteudo.cores} whatsapp={conteudo.config.loja.whatsapp} />
```
por
```tsx
        <SecaoGrade produto={produto} cores={conteudo.cores} />
```

- [ ] **Step 4: Rodar os testes e a checagem de tipos**

Run: `npm test && npm run typecheck`
Expected: 298 testes passando (+2: o arquivo da `SecaoGrade` passa de 2 para 4 testes), sem erros de tipo.

- [ ] **Step 5: Ajustar os testes ponta a ponta da fase 2**

Em `e2e/produto.spec.ts`, no teste "coleira de polipropileno: tabela Tamanho · Ref. · Medida e ?ref= destaca a linha", acrescente antes do `await semViolacoesGraves(page);`:
```ts
    // A grade também destaca o Nº 05: a linha da planilha no computador, a da faixa aberta no celular.
    const grade = page.getByRole('region', { name: 'Grade de pedido' });
    await expect(grade.locator('[aria-current="true"]:visible')).toHaveCount(1);
    await expect(grade.locator('[aria-current="true"]:visible')).toContainText('Nº 05');
```
e troque o teste da bainha inteiro por:
```ts
  test('bainha: sem tabela de medidas e com um controle de quantidade por tamanho na grade de pedido', async ({ page }) => {
    await page.goto('/p/bainha-couro-para-facao');
    await expect(page.getByRole('table', { name: 'Medidas' })).toHaveCount(0);
    const grade = page.getByRole('region', { name: 'Grade de pedido' });
    await expect(grade.getByRole('list', { name: 'Tamanho do facão' }).getByRole('listitem')).toHaveCount(6);
    await expect(grade.getByRole('textbox', { name: '10"', exact: true })).toHaveValue('0');
    await expect(grade.getByRole('link', { name: /WhatsApp/ })).toHaveCount(0);
  });
```

Em `e2e/celular.spec.ts`, no teste dos alvos da página de produto:
- troque o título por `'na página de produto, trilha, pontos, busca e grade têm alvo de pelo menos 44 px'`;
- troque a linha `page.getByRole('link', { name: 'Falar no WhatsApp →' }),` por:
  ```ts
      page.getByRole('button', { name: 'Diminuir Quantidade' }),
      page.getByRole('textbox', { name: 'Quantidade' }),
      page.getByRole('button', { name: 'Aumentar Quantidade' }),
      page.getByRole('button', { name: /^Adicionar ao pedido/ }),
  ```

- [ ] **Step 6: Rodar o build e os testes ponta a ponta**

Run: `npm run build`
Expected: o build termina com as mesmas rotas da fase 2 (`/`, `/linha/[linha]`, `/p/[id]` com 16 caminhos, `/sitemap.xml` e `/robots.txt`).

Confira a porta 4173 (Global Constraints) e rode: `npm run test:e2e`
Expected: 53 testes passando em `desktop` e `celular`; os marcados para um só aparelho são pulados no outro.

- [ ] **Step 7: Commit**

```bash
git add src/componentes/grade/GradePedidoComRef.tsx src/componentes/produto/ "src/app/p/[id]/page.tsx" e2e/produto.spec.ts e2e/celular.spec.ts
git commit -m "feat: grade de pedido na página de produto, com ?ref= destacando a linha"
```

---

### Task 11: Botão "Pedido" no cabeçalho, selo "No pedido" nos cartões e aviso de reconciliação

**Files:**
- Create: `src/componentes/pedido/BotaoPedido.tsx`
- Create: `src/componentes/pedido/SeloNoPedido.tsx`
- Test: `src/componentes/pedido/BotaoPedido.test.tsx` (cobre o botão e o selo)
- Create: `src/componentes/pedido/AvisoPedido.tsx`
- Test: `src/componentes/pedido/AvisoPedido.test.tsx`
- Modify: `src/componentes/layout/Cabecalho.tsx`, `src/componentes/layout/Cabecalho.test.tsx`
- Modify: `src/componentes/vitrine/CartaoProduto.tsx`, `src/componentes/vitrine/CartaoProduto.test.tsx`
- Modify: `src/app/layout.tsx`
- Modify: `e2e/celular.spec.ts`

**Interfaces:**
- Consumes:
  - `usePedido` (Tarefa 6);
  - `armazemPedido`, `itemDoPedido`, `totalDoItem`, `salvarItem` e `removerItem` (Tarefa 3);
  - `reconciliar`, `textoRemocao` e `Remocao` (Tarefa 4);
  - `carregarIndice` e `limparCacheIndice` (fase 2);
  - `plural`;
  - `usePathname` de `next/navigation`.
- Produces:
  - `BotaoPedido()`;
  - `SeloNoPedido({ produtoId })`;
  - `AvisoPedido()`, a faixa "Atualizamos seu pedido", com `role="status"` sempre presente e vazia quando não há aviso.

**Regras** (spec §8.1, §8.3, §8.7 e Decisões 4 e 15):
- `BotaoPedido` fica ao lado da `Busca`, antes do menu "Linhas".
- `SeloNoPedido` fica dentro de `<div className="mt-auto pt-4">` do cartão, antes do botão "+ Montar grade" / "+ Adicionar".
- `AvisoPedido`:
  - só roda se o pedido tiver itens;
  - "Ver pedido" e "Fechar" escondem a faixa;
  - se o catálogo falhar, nada acontece.

- [ ] **Step 1: Escrever os testes (falhando)**

`src/componentes/pedido/BotaoPedido.test.tsx`:
```tsx
// @vitest-environment jsdom
import { act, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { armazemPedido } from '@/lib/pedido/armazem';
import { removerItem, salvarItem } from '@/lib/pedido/pedido';
import { BotaoPedido } from './BotaoPedido';
import { SeloNoPedido } from './SeloNoPedido';

const caminho = vi.hoisted(() => ({ atual: '/' }));
vi.mock('next/navigation', () => ({ usePathname: () => caminho.atual }));

const coleira = { produtoId: 'coleira-teste', nome: 'Coleira Teste', quantidades: { 'n-03|azul': 30, 'n-04|preto': 5 } };
const cinto = { produtoId: 'cinto-teste', nome: 'Cinto Teste', quantidades: { _: 6 } };

describe('BotaoPedido', () => {
  beforeEach(() => {
    localStorage.clear();
    armazemPedido.esquecer();
    caminho.atual = '/';
  });

  it('leva ao pedido e diz quantos produtos ele tem', () => {
    render(<BotaoPedido />);
    const botao = screen.getByRole('link', { name: 'Pedido, vazio' });
    expect(botao).toHaveAttribute('href', '/pedido');
    act(() => armazemPedido.atualizar((p) => salvarItem(p, coleira)));
    expect(screen.getByRole('link', { name: 'Pedido, 1 produto' })).toHaveTextContent('1');
    act(() => armazemPedido.atualizar((p) => salvarItem(p, cinto)));
    expect(screen.getByRole('link', { name: 'Pedido, 2 produtos' })).toBeInTheDocument();
  });

  it('marca a página atual em /pedido', () => {
    caminho.atual = '/pedido';
    render(<BotaoPedido />);
    expect(screen.getByRole('link', { name: 'Pedido, vazio' })).toHaveAttribute('aria-current', 'page');
  });
});

describe('SeloNoPedido', () => {
  beforeEach(() => {
    localStorage.clear();
    armazemPedido.esquecer();
  });

  it('mostra "No pedido · N un." só enquanto o produto está no pedido', () => {
    armazemPedido.atualizar((p) => salvarItem(p, coleira));
    const { container } = render(<SeloNoPedido produtoId="coleira-teste" />);
    expect(screen.getByText('No pedido · 35 un.')).toBeInTheDocument();
    act(() => armazemPedido.atualizar((p) => removerItem(p, 'coleira-teste')));
    expect(container).toBeEmptyDOMElement();
  });
});
```

`src/componentes/pedido/AvisoPedido.test.tsx`:
```tsx
// @vitest-environment jsdom
import { fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { limparCacheIndice } from '@/lib/busca/carregar-indice';
import { conteudoExemplo } from '@/lib/conteudo/exemplo';
import { gerarCatalogo } from '@/lib/conteudo/indice';
import { armazemPedido } from '@/lib/pedido/armazem';
import { salvarItem, type ItemPedido } from '@/lib/pedido/pedido';
import { AvisoPedido } from './AvisoPedido';

const catalogo = gerarCatalogo(conteudoExemplo(), '2026-10-01T12:00:00.000Z');
const ok = () => ({ ok: true, status: 200, json: async () => catalogo }) as Response;
const falha = () => ({ ok: false, status: 500, json: async () => ({}) }) as Response;

const guia: ItemPedido = { produtoId: 'guia-antiga', nome: 'Guia Antiga', quantidades: { _: 3 } };
const coleira: ItemPedido = { produtoId: 'coleira-teste', nome: 'Coleira Teste', quantidades: { 'n-03|azul': 10, 'n-02|azul': 2 } };
const cinto: ItemPedido = { produtoId: 'cinto-teste', nome: 'Cinto Teste', quantidades: { _: 6 } };

function comPedido(...itens: ItemPedido[]) {
  for (const item of itens) armazemPedido.atualizar((p) => salvarItem(p, item));
}

describe('AvisoPedido', () => {
  const buscarArquivo = vi.fn();

  beforeEach(() => {
    localStorage.clear();
    armazemPedido.esquecer();
    limparCacheIndice();
    buscarArquivo.mockReset().mockResolvedValue(ok());
    vi.stubGlobal('fetch', buscarArquivo);
  });
  afterEach(() => vi.unstubAllGlobals());

  it('tira do pedido o que saiu do catálogo, grava e mostra o que saiu', async () => {
    comPedido(guia, coleira, cinto);
    render(<AvisoPedido />);
    expect(await screen.findByText('Atualizamos seu pedido')).toBeInTheDocument();
    expect(screen.getByText('Guia Antiga foi removido porque saiu do catálogo.')).toBeInTheDocument();
    expect(screen.getByText('Coleira Teste: 1 variação saiu do catálogo.')).toBeInTheDocument();
    expect(armazemPedido.obter().itens).toEqual([{ ...coleira, quantidades: { 'n-03|azul': 10 } }, cinto]);
    expect(JSON.parse(localStorage.getItem('ra-pedido-v1')!).itens).toHaveLength(2);
    expect(screen.getByRole('link', { name: 'Ver pedido' })).toHaveAttribute('href', '/pedido');
    fireEvent.click(screen.getByRole('button', { name: 'Fechar' }));
    expect(screen.queryByText('Atualizamos seu pedido')).toBeNull();
  });

  it('pedido em dia: confere o catálogo e não mostra nada', async () => {
    comPedido(cinto);
    render(<AvisoPedido />);
    await vi.waitFor(() => expect(buscarArquivo).toHaveBeenCalledWith('/catalogo.json'));
    expect(screen.getByRole('status')).toBeEmptyDOMElement();
    expect(armazemPedido.obter().itens).toEqual([cinto]);
  });

  it('sem pedido, nem baixa o catálogo', () => {
    render(<AvisoPedido />);
    expect(buscarArquivo).not.toHaveBeenCalled();
  });

  it('se o catálogo não vier, deixa o pedido como está e não avisa nada', async () => {
    buscarArquivo.mockResolvedValue(falha());
    comPedido(guia);
    render(<AvisoPedido />);
    await vi.waitFor(() => expect(buscarArquivo).toHaveBeenCalled());
    await new Promise((resolver) => setTimeout(resolver, 0));
    expect(screen.getByRole('status')).toBeEmptyDOMElement();
    expect(armazemPedido.obter().itens).toEqual([guia]);
  });
});
```

Em `src/componentes/layout/Cabecalho.test.tsx`, acrescente dentro do `describe('Cabecalho')`, antes do teste "tem o botão da busca com o atalho "/"":
```tsx
  it('tem o botão do pedido, vazio enquanto não há itens', () => {
    render(<Cabecalho linhas={linhasVisiveis(conteudoExemplo())} />);
    expect(screen.getByRole('link', { name: 'Pedido, vazio' })).toHaveAttribute('href', '/pedido');
  });
```

Em `src/componentes/vitrine/CartaoProduto.test.tsx`:
- troque `import { describe, expect, it } from 'vitest';` por `import { beforeEach, describe, expect, it } from 'vitest';`;
- acrescente, depois do import de `Grade`:
  ```tsx
  import { armazemPedido } from '@/lib/pedido/armazem';
  import { salvarItem } from '@/lib/pedido/pedido';
  ```
- acrescente no começo do `describe('CartaoProduto')`:
  ```tsx
    beforeEach(() => {
      localStorage.clear();
      armazemPedido.esquecer();
    });

    it('mostra o selo "No pedido" com as unidades quando o produto já está no pedido', () => {
      armazemPedido.atualizar((p) =>
        salvarItem(p, { produtoId: 'coleira-teste', nome: 'Coleira Teste', quantidades: { 'n-03|azul': 30, 'n-04|preto': 5 } }),
      );
      render(<CartaoProduto produto={coleira} categoriaNome="Coleiras" cores={cores} />);
      expect(screen.getByText('No pedido · 35 un.')).toBeInTheDocument();
    });

    it('fora do pedido, não há selo', () => {
      render(<CartaoProduto produto={coleira} categoriaNome="Coleiras" cores={cores} />);
      expect(screen.queryByText(/No pedido/)).toBeNull();
    });
  ```

- [ ] **Step 2: Rodar e ver falhar**

Run: `npm test -- src/componentes/pedido src/componentes/layout/Cabecalho src/componentes/vitrine/CartaoProduto`
Expected:
- FAIL em `BotaoPedido.test.tsx` e `AvisoPedido.test.tsx`, porque os módulos não existem;
- FAIL no teste novo do `Cabecalho` (não há link "Pedido, vazio") e no do selo do `CartaoProduto`.

- [ ] **Step 3: Implementar o botão, o selo e o aviso**

`src/componentes/pedido/BotaoPedido.tsx`:
```tsx
'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { plural } from '@/lib/texto/plural';
import { usePedido } from './usePedido';

function Prancheta() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" className="size-5 shrink-0" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M8 4H5v17h14V4h-3" />
      <path d="M8 2.5h8V6H8zM8.5 11h7M8.5 15h7M8.5 19h4" />
    </svg>
  );
}

/** Botão "Pedido" do cabeçalho (spec §8.1), com o número de produtos no pedido. */
export function BotaoPedido() {
  const quantidade = usePedido().itens.length;
  const atual = usePathname() === '/pedido';
  const nome = quantidade > 0 ? `Pedido, ${quantidade} ${plural(quantidade, 'produto', 'produtos')}` : 'Pedido, vazio';
  return (
    <Link
      href="/pedido"
      aria-label={nome}
      aria-current={atual ? 'page' : undefined}
      className="flex min-h-11 min-w-11 items-center justify-center gap-2 border border-papel/40 px-3 text-papel hover:bg-white/10 aria-[current=page]:bg-white/10"
    >
      <Prancheta />
      <span aria-hidden="true" className="hidden font-mono text-xs uppercase sm:inline">
        Pedido
      </span>
      {quantidade > 0 && (
        <span aria-hidden="true" className="min-w-5 bg-caramelo-acao px-1 text-center font-mono text-[11px] font-semibold leading-5 text-white">
          {quantidade}
        </span>
      )}
    </Link>
  );
}
```

`src/componentes/pedido/SeloNoPedido.tsx`:
```tsx
'use client';

import { itemDoPedido, totalDoItem } from '@/lib/pedido/pedido';
import { usePedido } from './usePedido';

/** Selo "No pedido · 35 un." do cartão (spec §8.3). Fora do pedido, não mostra nada. */
export function SeloNoPedido({ produtoId }: { produtoId: string }) {
  const item = itemDoPedido(usePedido(), produtoId);
  if (!item) return null;
  return (
    <p className="mb-2 inline-block bg-caramelo-claro px-2 py-1 font-mono text-[11px] font-semibold uppercase text-caramelo-acao">
      No pedido · {totalDoItem(item)} un.
    </p>
  );
}
```

`src/componentes/pedido/AvisoPedido.tsx`:
```tsx
'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { carregarIndice } from '@/lib/busca/carregar-indice';
import { armazemPedido } from '@/lib/pedido/armazem';
import { reconciliar, textoRemocao, type Remocao } from '@/lib/pedido/reconciliar';

/**
 * Reconciliação do pedido (spec §8.7): ao carregar qualquer página com pedido, compara com o `/catalogo.json`, grava
 * o pedido corrigido e mostra o que saiu. Sem pedido, não baixa nada; se o catálogo falhar, tenta na próxima página.
 */
export function AvisoPedido() {
  const [remocoes, setRemocoes] = useState<Remocao[]>([]);

  useEffect(() => {
    if (armazemPedido.obter().itens.length === 0) return;
    let ativo = true;
    carregarIndice().then(
      (indice) => {
        if (!ativo) return;
        let encontradas: Remocao[] = [];
        armazemPedido.atualizar((pedido) => {
          const resultado = reconciliar(pedido, indice.produtos);
          encontradas = resultado.remocoes;
          return resultado.pedido;
        });
        if (encontradas.length > 0) setRemocoes(encontradas);
      },
      () => {},
    );
    return () => {
      ativo = false;
    };
  }, []);

  const fechar = () => setRemocoes([]);

  return (
    <div role="status">
      {remocoes.length > 0 && (
        <div className="border-b-2 border-caramelo bg-caramelo-claro">
          <div className="mx-auto max-w-7xl px-4 py-3 sm:px-6">
            <p className="font-mono text-xs font-semibold uppercase text-caramelo-acao">Atualizamos seu pedido</p>
            <ul className="mt-1 list-disc pl-5 text-sm">
              {remocoes.map((r) => (
                <li key={r.produtoId}>{textoRemocao(r)}</li>
              ))}
            </ul>
            <div className="mt-2 flex flex-wrap gap-2">
              <Link
                href="/pedido"
                onClick={fechar}
                className="inline-flex min-h-11 items-center border border-marinho px-4 font-mono text-xs uppercase text-marinho hover:bg-white"
              >
                Ver pedido
              </Link>
              <button type="button" onClick={fechar} className="min-h-11 px-4 font-mono text-xs uppercase text-marinho underline">
                Fechar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
```

- [ ] **Step 4: Ligar no cabeçalho, no cartão e no layout**

Em `src/componentes/layout/Cabecalho.tsx`:
- acrescente, depois do import do `Logo`:
  ```tsx
  import { BotaoPedido } from '@/componentes/pedido/BotaoPedido';
  ```
- troque `          <Busca />` por
  ```tsx
            <Busca />
            <BotaoPedido />
  ```

Em `src/componentes/vitrine/CartaoProduto.tsx`:
- acrescente, depois de `import type { ReactNode } from 'react';`:
  ```tsx
  import { SeloNoPedido } from '@/componentes/pedido/SeloNoPedido';
  ```
- troque `      <div className="mt-auto pt-4">` por
  ```tsx
        <div className="mt-auto pt-4">
          <SeloNoPedido produtoId={produto.id} />
  ```

Em `src/app/layout.tsx`:
- acrescente, depois do import do `Rodape`:
  ```tsx
  import { AvisoPedido } from '@/componentes/pedido/AvisoPedido';
  ```
- troque `        <Cabecalho linhas={linhasVisiveis(conteudo)} />` por
  ```tsx
          <Cabecalho linhas={linhasVisiveis(conteudo)} />
          <AvisoPedido />
  ```

- [ ] **Step 5: Rodar os testes e a checagem de tipos**

Run: `npm test && npm run typecheck`
Expected: 308 testes passando (+10), sem erros de tipo.

- [ ] **Step 6: Incluir o botão "Pedido" no teste de alvos do celular**

Em `e2e/celular.spec.ts`, no teste dos alvos da página de produto:
- troque o título por `'na página de produto, trilha, pontos, busca, pedido e grade têm alvo de pelo menos 44 px'`;
- acrescente na lista `alvos`, logo depois do botão da busca:
  ```ts
      page.getByRole('link', { name: /^Pedido,/ }),
  ```

- [ ] **Step 7: Rodar o build e os testes ponta a ponta**

Run: `npm run build`
Expected: o build termina com as mesmas rotas da Tarefa 10.

Confira a porta 4173 e rode: `npm run test:e2e`
Expected:
- 53 testes passando;
- em 320 px, logo, lupa, botão "Pedido" e "Linhas" cabem no cabeçalho, porque os testes de rolagem horizontal continuam passando.

- [ ] **Step 8: Commit**

```bash
git add src/componentes/pedido/ src/componentes/layout/ src/componentes/vitrine/CartaoProduto.tsx src/componentes/vitrine/CartaoProduto.test.tsx src/app/layout.tsx e2e/celular.spec.ts
git commit -m "feat: botão \"Pedido\" no cabeçalho, selo \"No pedido\" e aviso de reconciliação"
```

---

### Task 12: Página `/pedido` (lista, formulário do lojista e envio pelo WhatsApp)

**Files:**
- Create: `src/componentes/pedido/copiarTexto.ts`
- Create: `src/componentes/pedido/FormularioLojista.tsx`
- Create: `src/componentes/pedido/ItemDoPedido.tsx`
- Create: `src/componentes/pedido/EnvioPedido.tsx`
- Test: `src/componentes/pedido/EnvioPedido.test.tsx`
- Create: `src/componentes/pedido/PaginaPedido.tsx`
- Test: `src/componentes/pedido/PaginaPedido.test.tsx`
- Create: `src/app/pedido/page.tsx`

**Interfaces:**
- Consumes:
  - `DialogoConfirmacao`, `usePedido`, `usePedidoPersistente` e `useHidratado` (Tarefa 6);
  - `armazemPedido`, `definirLojista`, `limparItens`, `removerItem` e `salvarItem` (Tarefa 3);
  - `CAMPOS_LOJISTA`, `LIMITE_OBSERVACOES`, `UFS`, `validarLojista` e os tipos do lojista (Tarefa 2);
  - `resumirPedido`, `textoLinha`, `ResumoItem`, `montarMensagem`, `cabeNoLink`, `LIMITE_MENSAGEM_WHATSAPP` e `linkWhatsApp` (Tarefa 5);
  - `carregarIndice`, `limparCacheIndice`, `gerarCatalogo` (só nos testes), `EtiquetaRef`, `urlWebp`, `plural`, `metadadosDaPagina`, `obterConteudo` e `linhasVisiveis` (fases 1 e 2).
- Produces:
  - a rota `/pedido`;
  - `PaginaPedido({ whatsapp, nomeLoja, hrefMontar })`;
  - `EnvioPedido({ itens, lojista, whatsapp, nomeLoja, limiteMensagem? })`, em que `limiteMensagem` só existe para os testes;
  - `ItemDoPedido({ resumo, aoRemover })` e `FormularioLojista({ dados, erros, aoMudar })`;
  - `copiarTexto(texto): Promise<void>`.

**Regras** (spec §8.7 e Decisões 12 a 14):
- **Campos do formulário:**
  - têm ids `lojista-<campo>` e erros em `lojista-<campo>-erro`, ligados por `aria-describedby`;
  - o CNPJ tem a dica "Só números ou letras e números, com ou sem pontuação.", e as observações o contador "N/500";
  - os rótulos são "Nome da loja ou razão social", "CNPJ (opcional)", "Cidade", "UF", "Comprador" e "Observações (opcional)".
- **Botões:** "Enviar pelo WhatsApp" (`type="submit"` de um `<form noValidate>`), "Copiar pedido" e "Limpar pedido".
- **Erro de validação:** "Confira os campos destacados." em `role="alert"`.
- **Metadados da rota:** leia antes a seção `robots` de `node_modules/next/dist/docs/01-app/03-api-reference/04-functions/generate-metadata.md`. Os metadados vêm de `metadadosDaPagina` (canônico `/pedido`), mais `robots: { index: false, follow: true }`.

- [ ] **Step 1: Escrever os testes (falhando)**

`src/componentes/pedido/EnvioPedido.test.tsx` (congela só o `Date`, para conferir o link inteiro):
```tsx
// @vitest-environment jsdom
import { fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { conteudoExemplo } from '@/lib/conteudo/exemplo';
import { gerarCatalogo } from '@/lib/conteudo/indice';
import { armazemPedido } from '@/lib/pedido/armazem';
import { salvarItem } from '@/lib/pedido/pedido';
import { resumirPedido } from '@/lib/pedido/resumo';
import { linkWhatsApp } from '@/lib/pedido/whatsapp';
import { EnvioPedido } from './EnvioPedido';
import { usePedido } from './usePedido';

const produtos = gerarCatalogo(conteudoExemplo(), '2026-10-01T12:00:00.000Z').produtos;
const WHATSAPP = '554935552636';

function Envio({ limiteMensagem }: { limiteMensagem?: number }) {
  const pedido = usePedido();
  return (
    <EnvioPedido
      itens={resumirPedido(pedido, produtos)}
      lojista={pedido.lojista}
      whatsapp={WHATSAPP}
      nomeLoja="Real Acessórios"
      limiteMensagem={limiteMensagem}
    />
  );
}

const campo = (nome: string | RegExp) => screen.getByRole('textbox', { name: nome });
const digitar = (nome: string | RegExp, valor: string) => fireEvent.change(campo(nome), { target: { value: valor } });

function preencher() {
  digitar('Nome da loja ou razão social', 'Pet Shop Exemplo Ltda');
  digitar('Cidade', 'Chapecó');
  fireEvent.change(screen.getByRole('combobox', { name: 'UF' }), { target: { value: 'SC' } });
  digitar('Comprador', 'Maria');
}

const MENSAGEM = [
  '*PEDIDO · Real Acessórios*',
  'Gerado em 01/10/2026 14:32 pelo catálogo online',
  'Loja: Pet Shop Exemplo Ltda',
  'Cidade: Chapecó/SC · Comprador: Maria',
  '',
  '*1) Cinto Teste* (Ref. 1727)',
  'Quantidade: 6 un.',
  '',
  '*Total: 6 un. em 1 produto*',
].join('\n');

describe('EnvioPedido', () => {
  const abrir = vi.fn();
  const escrever = vi.fn();

  beforeEach(() => {
    localStorage.clear();
    armazemPedido.esquecer();
    armazemPedido.atualizar((p) => salvarItem(p, { produtoId: 'cinto-teste', nome: 'Cinto Teste', quantidades: { _: 6 } }));
    abrir.mockReset().mockReturnValue(null);
    vi.spyOn(window, 'open').mockImplementation(abrir);
    escrever.mockReset().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: escrever } });
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date(2026, 9, 1, 14, 32));
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
    Reflect.deleteProperty(navigator, 'clipboard');
  });

  it('grava cada campo no pedido enquanto o lojista digita', () => {
    render(<Envio />);
    digitar('Cidade', 'Joaçaba');
    expect(armazemPedido.obter().lojista.cidade).toBe('Joaçaba');
    expect(campo('Cidade')).toHaveValue('Joaçaba');
  });

  it('com campos faltando, mostra os erros, foca o primeiro e não abre o WhatsApp', () => {
    render(<Envio />);
    fireEvent.click(screen.getByRole('button', { name: 'Enviar pelo WhatsApp' }));
    expect(abrir).not.toHaveBeenCalled();
    expect(screen.getByRole('alert')).toHaveTextContent('Confira os campos destacados.');
    expect(campo('Nome da loja ou razão social')).toHaveFocus();
    expect(campo('Nome da loja ou razão social')).toHaveAttribute('aria-invalid', 'true');
    expect(campo('Nome da loja ou razão social')).toHaveAccessibleDescription('Informe o nome da loja ou a razão social.');
    expect(screen.getByText('Escolha a UF.')).toBeInTheDocument();
    digitar('Nome da loja ou razão social', 'Pet Shop');
    expect(screen.queryByText('Informe o nome da loja ou a razão social.')).toBeNull();
  });

  it('CNPJ é opcional, mas, se preenchido, precisa ser válido', () => {
    render(<Envio />);
    preencher();
    digitar(/^CNPJ/, '11.222.333/0001-82');
    fireEvent.click(screen.getByRole('button', { name: 'Enviar pelo WhatsApp' }));
    expect(abrir).not.toHaveBeenCalled();
    expect(campo(/^CNPJ/)).toHaveFocus();
    expect(screen.getByText('CNPJ inválido. Confira os números e as letras.')).toBeInTheDocument();
    digitar(/^CNPJ/, '12.abc.345/01de-35');
    fireEvent.click(screen.getByRole('button', { name: 'Enviar pelo WhatsApp' }));
    expect(abrir).toHaveBeenCalledTimes(1);
  });

  it('mensagem curta: abre o wa.me com o texto e pergunta "Conseguiu enviar?"', () => {
    render(<Envio />);
    preencher();
    fireEvent.click(screen.getByRole('button', { name: 'Enviar pelo WhatsApp' }));
    const link = linkWhatsApp(WHATSAPP, MENSAGEM);
    expect(abrir).toHaveBeenCalledWith(link, '_blank', 'noopener');
    expect(escrever).not.toHaveBeenCalled();
    const dialogo = screen.getByRole('dialog', { name: 'Conseguiu enviar?' });
    expect(within(dialogo).getByRole('link', { name: 'abra a conversa por aqui' })).toHaveAttribute('href', link);
    fireEvent.click(within(dialogo).getByRole('button', { name: 'Sim, limpar pedido' }));
    expect(armazemPedido.obter().itens).toEqual([]);
    expect(armazemPedido.obter().lojista.loja).toBe('Pet Shop Exemplo Ltda');
  });

  it('"Não, manter" fecha a pergunta e mantém o pedido', () => {
    render(<Envio />);
    preencher();
    fireEvent.click(screen.getByRole('button', { name: 'Enviar pelo WhatsApp' }));
    const dialogo = screen.getByRole('dialog', { name: 'Conseguiu enviar?' });
    fireEvent.click(within(dialogo).getByRole('button', { name: 'Não, manter' }));
    expect(dialogo).not.toHaveAttribute('open');
    expect(armazemPedido.obter().itens).toHaveLength(1);
  });

  it('mensagem acima do limite: copia, abre o wa.me sem texto e pede para colar', async () => {
    render(<Envio limiteMensagem={10} />);
    preencher();
    fireEvent.click(screen.getByRole('button', { name: 'Enviar pelo WhatsApp' }));
    expect(escrever).toHaveBeenCalledWith(MENSAGEM);
    expect(abrir).toHaveBeenCalledWith(`https://wa.me/${WHATSAPP}`, '_blank', 'noopener');
    const dialogo = screen.getByRole('dialog', { name: 'Conseguiu enviar?' });
    expect(await within(dialogo).findByText('cole a mensagem na conversa')).toBeInTheDocument();
  });

  it('mensagem acima do limite e cópia que falha: mostra o texto para copiar à mão', async () => {
    escrever.mockRejectedValue(new Error('negado'));
    render(<Envio limiteMensagem={10} />);
    preencher();
    fireEvent.click(screen.getByRole('button', { name: 'Enviar pelo WhatsApp' }));
    const dialogo = screen.getByRole('dialog', { name: 'Conseguiu enviar?' });
    expect(await within(dialogo).findByRole('textbox', { name: 'Mensagem do pedido' })).toHaveValue(MENSAGEM);
  });

  it('"Copiar pedido" valida, copia a mesma mensagem e confirma; se falhar, mostra o texto', async () => {
    render(<Envio />);
    fireEvent.click(screen.getByRole('button', { name: 'Copiar pedido' }));
    expect(escrever).not.toHaveBeenCalled();
    preencher();
    fireEvent.click(screen.getByRole('button', { name: 'Copiar pedido' }));
    expect(escrever).toHaveBeenCalledWith(MENSAGEM);
    expect(await screen.findByText('Pedido copiado. Cole onde quiser enviar.')).toBeInTheDocument();
    escrever.mockRejectedValue(new Error('negado'));
    fireEvent.click(screen.getByRole('button', { name: 'Copiar pedido' }));
    expect(await screen.findByRole('textbox', { name: 'Mensagem do pedido' })).toHaveValue(MENSAGEM);
  });

  it('"Limpar pedido" pede confirmação e mantém os dados da loja', () => {
    render(<Envio />);
    digitar('Comprador', 'Maria');
    fireEvent.click(screen.getByRole('button', { name: 'Limpar pedido' }));
    const dialogo = screen.getByRole('dialog', { name: 'Limpar o pedido?' });
    fireEvent.click(within(dialogo).getByRole('button', { name: 'Limpar pedido' }));
    expect(armazemPedido.obter().itens).toEqual([]);
    expect(armazemPedido.obter().lojista.comprador).toBe('Maria');
  });
});
```

`src/componentes/pedido/PaginaPedido.test.tsx`:
```tsx
// @vitest-environment jsdom
import { fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { limparCacheIndice } from '@/lib/busca/carregar-indice';
import { conteudoExemplo } from '@/lib/conteudo/exemplo';
import { gerarCatalogo } from '@/lib/conteudo/indice';
import { armazemPedido } from '@/lib/pedido/armazem';
import { salvarItem } from '@/lib/pedido/pedido';
import { PaginaPedido } from './PaginaPedido';

const catalogo = gerarCatalogo(conteudoExemplo(), '2026-10-01T12:00:00.000Z');
const ok = () => ({ ok: true, status: 200, json: async () => catalogo }) as Response;
const falha = () => ({ ok: false, status: 500, json: async () => ({}) }) as Response;

function comPedido() {
  armazemPedido.atualizar((p) =>
    salvarItem(p, { produtoId: 'coleira-teste', nome: 'Coleira Teste', quantidades: { 'n-04|azul': 6, 'n-03|azul': 10 } }),
  );
  armazemPedido.atualizar((p) => salvarItem(p, { produtoId: 'cinto-teste', nome: 'Cinto Teste', quantidades: { _: 6 } }));
}

const pagina = <PaginaPedido whatsapp="554935552636" nomeLoja="Real Acessórios" hrefMontar="/linha/profissional" />;

describe('PaginaPedido', () => {
  const buscarArquivo = vi.fn();

  beforeEach(() => {
    localStorage.clear();
    armazemPedido.esquecer();
    limparCacheIndice();
    buscarArquivo.mockReset().mockResolvedValue(ok());
    vi.stubGlobal('fetch', buscarArquivo);
  });
  afterEach(() => vi.unstubAllGlobals());

  it('lista os produtos na ordem de inclusão, com as células, o subtotal e o total', async () => {
    comPedido();
    render(pagina);
    expect(screen.getByText('Carregando o pedido…')).toBeInTheDocument();
    expect(await screen.findByRole('heading', { level: 3, name: 'Coleira Teste' })).toBeInTheDocument();
    const titulos = screen.getAllByRole('heading', { level: 3 }).map((h) => h.textContent);
    expect(titulos).toEqual(['Coleira Teste', 'Cinto Teste']);
    expect(screen.getByText('Nº 03 (Ref. 1594): Azul 10')).toBeInTheDocument();
    expect(screen.getByText('Nº 04 (Ref. 1595): Azul 6')).toBeInTheDocument();
    expect(screen.getByText('Quantidade: 6 un.')).toBeInTheDocument();
    expect(screen.getByText('REF. 1727')).toBeInTheDocument();
    expect(screen.getByText('2 produtos · 22 un.')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Editar grade de Coleira Teste' })).toHaveAttribute('href', '/p/coleira-teste#grade');
  });

  it('pedido vazio convida a montar o pedido e nem baixa o catálogo', () => {
    render(pagina);
    expect(screen.getByText('Seu pedido está vazio.')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Montar pedido →' })).toHaveAttribute('href', '/linha/profissional');
    expect(buscarArquivo).not.toHaveBeenCalled();
  });

  it('catálogo fora do ar: avisa e "Tentar de novo" funciona', async () => {
    buscarArquivo.mockResolvedValueOnce(falha());
    comPedido();
    render(pagina);
    fireEvent.click(await screen.findByRole('button', { name: 'Tentar de novo' }));
    expect(await screen.findByRole('heading', { level: 3, name: 'Coleira Teste' })).toBeInTheDocument();
  });

  it('"Remover" pede confirmação e tira só aquele produto', async () => {
    comPedido();
    render(pagina);
    fireEvent.click(await screen.findByRole('button', { name: 'Remover Coleira Teste do pedido' }));
    const dialogo = screen.getByRole('dialog', { name: 'Remover Coleira Teste?' });
    fireEvent.click(within(dialogo).getByRole('button', { name: 'Remover' }));
    expect(armazemPedido.obter().itens.map((i) => i.produtoId)).toEqual(['cinto-teste']);
    expect(screen.getByText('1 produto · 6 un.')).toBeInTheDocument();
  });
});
```

- [ ] **Step 2: Rodar e ver falhar**

Run: `npm test -- src/componentes/pedido/EnvioPedido src/componentes/pedido/PaginaPedido`
Expected: FAIL nos dois arquivos, porque os módulos ainda não existem.

- [ ] **Step 3: Implementar a cópia, o formulário e o item**

`src/componentes/pedido/copiarTexto.ts`:
```ts
/**
 * Copia para a área de transferência. Chame dentro do clique: o writeText começa antes do primeiro await e por isso
 * conta como ação do usuário. Falha (sem permissão, sem HTTPS, navegador antigo) rejeita a promessa.
 */
export async function copiarTexto(texto: string): Promise<void> {
  if (!navigator.clipboard?.writeText) throw new Error('Área de transferência indisponível.');
  await navigator.clipboard.writeText(texto);
}
```

`src/componentes/pedido/FormularioLojista.tsx`:
```tsx
import type { ChangeEvent } from 'react';
import { LIMITE_OBSERVACOES, UFS, type CampoLojista, type DadosLojista, type ErrosLojista } from '@/lib/pedido/lojista';

type Props = { dados: DadosLojista; erros: ErrosLojista; aoMudar: (campo: CampoLojista, valor: string) => void };
type Elemento = HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement;

const ROTULO = 'block font-mono text-[11px] uppercase text-cinza';
const CAMPO =
  'mt-1 block min-h-11 w-full border-2 border-marinho bg-white px-3 text-base text-tinta aria-[invalid=true]:border-caramelo-acao';

/** Campos do lojista (spec §8.7). Os ids `lojista-<campo>` recebem o foco quando há erro. */
export function FormularioLojista({ dados, erros, aoMudar }: Props) {
  function ligar(campo: CampoLojista, descricao?: string) {
    const erro = erros[campo] ? `lojista-${campo}-erro` : undefined;
    const descritoPor = [descricao, erro].filter(Boolean).join(' ') || undefined;
    return {
      id: `lojista-${campo}`,
      name: campo,
      value: dados[campo],
      'aria-invalid': erros[campo] ? true : undefined,
      'aria-describedby': descritoPor,
      onChange: (e: ChangeEvent<Elemento>) => aoMudar(campo, e.target.value),
    };
  }

  function erro(campo: CampoLojista) {
    return erros[campo] ? (
      <p id={`lojista-${campo}-erro`} className="mt-1 text-sm text-caramelo-acao">
        {erros[campo]}
      </p>
    ) : null;
  }

  return (
    <div className="grid gap-4">
      <div>
        <label htmlFor="lojista-loja" className={ROTULO}>
          Nome da loja ou razão social
        </label>
        <input {...ligar('loja')} type="text" required autoComplete="organization" className={CAMPO} />
        {erro('loja')}
      </div>
      <div>
        <label htmlFor="lojista-cnpj" className={ROTULO}>
          CNPJ (opcional)
        </label>
        <input
          {...ligar('cnpj', 'lojista-cnpj-dica')}
          type="text"
          autoCapitalize="characters"
          spellCheck={false}
          className={`${CAMPO} font-mono`}
        />
        <p id="lojista-cnpj-dica" className="mt-1 text-xs text-cinza">
          Só números ou letras e números, com ou sem pontuação.
        </p>
        {erro('cnpj')}
      </div>
      <div className="grid grid-cols-[minmax(0,1fr)_6.5rem] gap-3">
        <div className="min-w-0">
          <label htmlFor="lojista-cidade" className={ROTULO}>
            Cidade
          </label>
          <input {...ligar('cidade')} type="text" required autoComplete="address-level2" className={CAMPO} />
          {erro('cidade')}
        </div>
        <div>
          <label htmlFor="lojista-uf" className={ROTULO}>
            UF
          </label>
          <select {...ligar('uf')} required autoComplete="address-level1" className={CAMPO}>
            <option value="">—</option>
            {UFS.map((uf) => (
              <option key={uf} value={uf}>
                {uf}
              </option>
            ))}
          </select>
          {erro('uf')}
        </div>
      </div>
      <div>
        <label htmlFor="lojista-comprador" className={ROTULO}>
          Comprador
        </label>
        <input {...ligar('comprador')} type="text" required autoComplete="name" className={CAMPO} />
        {erro('comprador')}
      </div>
      <div>
        <label htmlFor="lojista-observacoes" className={ROTULO}>
          Observações (opcional)
        </label>
        <textarea
          {...ligar('observacoes', 'lojista-observacoes-contador')}
          rows={3}
          maxLength={LIMITE_OBSERVACOES}
          className={`${CAMPO} py-2`}
        />
        <p id="lojista-observacoes-contador" className="mt-1 text-right font-mono text-[11px] text-cinza">
          {dados.observacoes.length}/{LIMITE_OBSERVACOES}
        </p>
        {erro('observacoes')}
      </div>
    </div>
  );
}
```

`src/componentes/pedido/ItemDoPedido.tsx`:
```tsx
import Link from 'next/link';
import { EtiquetaRef } from '@/componentes/vitrine/EtiquetaRef';
import { urlWebp } from '@/lib/imagens/variantes';
import { textoLinha, type ResumoItem } from '@/lib/pedido/resumo';

type Props = { resumo: ResumoItem; aoRemover: () => void };

/** Um produto na página do pedido (spec §8.7): foto, nome, REF geral, células, subtotal e ações. */
export function ItemDoPedido({ resumo, aoRemover }: Props) {
  const { produto } = resumo;
  return (
    <li className="flex gap-3 border-b border-borda py-4 sm:gap-4">
      <span className="size-20 shrink-0 bg-fundo-foto sm:size-24">
        <img
          src={urlWebp(produto.foto.arquivo, 400)}
          alt=""
          width={96}
          height={96}
          loading="lazy"
          decoding="async"
          className="size-full object-cover mix-blend-multiply"
        />
      </span>
      <div className="min-w-0 flex-1">
        {produto.ref && <EtiquetaRef>REF. {produto.ref}</EtiquetaRef>}
        <h3 className="texto-cartao mt-1 text-base leading-tight [overflow-wrap:anywhere]">{produto.nome}</h3>
        <ul className="mt-2 space-y-0.5 font-mono text-xs [overflow-wrap:anywhere]">
          {resumo.linhas.map((linha, i) => (
            <li key={i}>{textoLinha(linha)}</li>
          ))}
        </ul>
        <p className="mt-2 font-mono text-[11px] uppercase text-cinza">
          Subtotal: <strong className="text-marinho">{resumo.total} un.</strong>
        </p>
        <div className="mt-2 flex flex-wrap gap-2">
          <Link
            href={`/p/${produto.id}#grade`}
            aria-label={`Editar grade de ${produto.nome}`}
            className="inline-flex min-h-11 items-center border border-marinho px-3 font-mono text-xs uppercase text-marinho hover:bg-white"
          >
            Editar grade
          </Link>
          <button
            type="button"
            onClick={aoRemover}
            aria-label={`Remover ${produto.nome} do pedido`}
            className="min-h-11 px-3 font-mono text-xs uppercase text-cinza underline hover:text-tinta"
          >
            Remover
          </button>
        </div>
      </div>
    </li>
  );
}
```

- [ ] **Step 4: Implementar o envio**

`src/componentes/pedido/EnvioPedido.tsx`:
```tsx
'use client';

import { useState, type FormEvent } from 'react';
import { DialogoConfirmacao } from '@/componentes/comum/DialogoConfirmacao';
import { armazemPedido } from '@/lib/pedido/armazem';
import { CAMPOS_LOJISTA, validarLojista, type CampoLojista, type DadosLojista } from '@/lib/pedido/lojista';
import { montarMensagem } from '@/lib/pedido/mensagem';
import { definirLojista, limparItens } from '@/lib/pedido/pedido';
import type { ResumoItem } from '@/lib/pedido/resumo';
import { cabeNoLink, LIMITE_MENSAGEM_WHATSAPP, linkWhatsApp } from '@/lib/pedido/whatsapp';
import { copiarTexto } from './copiarTexto';
import { FormularioLojista } from './FormularioLojista';

type Props = {
  itens: ResumoItem[];
  lojista: DadosLojista;
  whatsapp: string;
  nomeLoja: string;
  /** Só para testes: troca o LIMITE_MENSAGEM_WHATSAPP. */
  limiteMensagem?: number;
};

/** Depois de abrir o WhatsApp: o link da conversa e, se a mensagem era longa, como ficou a cópia. */
type Envio = { link: string; mensagem: string; copia: 'nao-precisa' | 'copiando' | 'copiada' | 'falhou' };
type Copia = { estado: 'copiada' } | { estado: 'falhou'; mensagem: string } | null;

function TextoParaCopiar({ mensagem }: { mensagem: string }) {
  return (
    <div>
      <label htmlFor="pedido-mensagem" className="block font-mono text-[11px] uppercase text-cinza">
        Mensagem do pedido
      </label>
      <textarea
        id="pedido-mensagem"
        readOnly
        value={mensagem}
        rows={8}
        onFocus={(e) => e.currentTarget.select()}
        className="mt-1 block w-full border-2 border-marinho bg-white p-2 font-mono text-xs"
      />
    </div>
  );
}

/** Formulário do lojista e envio (spec §8.7): WhatsApp, cópia, "Limpar pedido" e "Conseguiu enviar?". */
export function EnvioPedido({ itens, lojista, whatsapp, nomeLoja, limiteMensagem = LIMITE_MENSAGEM_WHATSAPP }: Props) {
  const [tentou, setTentou] = useState(false);
  const [envio, setEnvio] = useState<Envio | null>(null);
  const [copia, setCopia] = useState<Copia>(null);
  const [confirmandoLimpar, setConfirmandoLimpar] = useState(false);
  const erros = tentou ? validarLojista(lojista) : {};
  const temErros = Object.keys(erros).length > 0;

  function mudarCampo(campo: CampoLojista, valor: string) {
    armazemPedido.atualizar((p) => definirLojista(p, { [campo]: valor }));
  }

  /** Valida e monta a mensagem. Com erro, foca o primeiro campo inválido e devolve null. */
  function prepararMensagem(): string | null {
    setTentou(true);
    const encontrados = validarLojista(lojista);
    const primeiro = CAMPOS_LOJISTA.find((campo) => encontrados[campo]);
    if (primeiro) {
      document.getElementById(`lojista-${primeiro}`)?.focus();
      return null;
    }
    return montarMensagem({ nomeLoja, lojista, itens, agora: new Date() });
  }

  // Tudo o que abre a aba roda dentro do clique, sem await antes, para o navegador não tratar como pop-up.
  function enviar(e: FormEvent) {
    e.preventDefault();
    const mensagem = prepararMensagem();
    if (!mensagem) return;
    setCopia(null);
    if (cabeNoLink(mensagem, limiteMensagem)) {
      const link = linkWhatsApp(whatsapp, mensagem);
      window.open(link, '_blank', 'noopener');
      setEnvio({ link, mensagem, copia: 'nao-precisa' });
      return;
    }
    const link = linkWhatsApp(whatsapp);
    const copiando = copiarTexto(mensagem);
    window.open(link, '_blank', 'noopener');
    setEnvio({ link, mensagem, copia: 'copiando' });
    copiando.then(
      () => setEnvio((atual) => (atual ? { ...atual, copia: 'copiada' } : atual)),
      () => setEnvio((atual) => (atual ? { ...atual, copia: 'falhou' } : atual)),
    );
  }

  function copiar() {
    const mensagem = prepararMensagem();
    if (!mensagem) return;
    copiarTexto(mensagem).then(
      () => setCopia({ estado: 'copiada' }),
      () => setCopia({ estado: 'falhou', mensagem }),
    );
  }

  return (
    <form noValidate onSubmit={enviar}>
      <FormularioLojista dados={lojista} erros={erros} aoMudar={mudarCampo} />
      <div className="mt-6 flex flex-wrap gap-2">
        <button
          type="submit"
          className="min-h-12 bg-caramelo-acao px-5 text-sm font-extrabold uppercase tracking-wide text-white [font-stretch:80%] hover:bg-caramelo-acao/90"
        >
          Enviar pelo WhatsApp
        </button>
        <button
          type="button"
          onClick={copiar}
          className="min-h-12 border-[1.5px] border-marinho px-4 text-xs font-bold uppercase tracking-wide text-marinho [font-stretch:80%] hover:bg-white"
        >
          Copiar pedido
        </button>
        <button
          type="button"
          onClick={() => setConfirmandoLimpar(true)}
          className="min-h-12 px-4 font-mono text-xs uppercase text-cinza underline hover:text-tinta"
        >
          Limpar pedido
        </button>
      </div>
      {temErros && (
        <p role="alert" className="mt-3 text-sm text-caramelo-acao">
          Confira os campos destacados.
        </p>
      )}
      <div role="status" className="mt-3 text-sm">
        {copia?.estado === 'copiada' && <p>Pedido copiado. Cole onde quiser enviar.</p>}
        {copia?.estado === 'falhou' && (
          <div className="space-y-2">
            <p>Não foi possível copiar sozinho. Selecione o texto abaixo e copie.</p>
            <TextoParaCopiar mensagem={copia.mensagem} />
          </div>
        )}
      </div>
      <DialogoConfirmacao
        aberto={envio !== null}
        titulo="Conseguiu enviar?"
        confirmar="Sim, limpar pedido"
        cancelar="Não, manter"
        aoConfirmar={() => {
          armazemPedido.atualizar(limparItens);
          setEnvio(null);
        }}
        aoFechar={() => setEnvio(null)}
      >
        {envio?.copia === 'copiando' && <p>Copiando o pedido…</p>}
        {envio?.copia === 'copiada' && (
          <p>
            A mensagem ficou longa para ir direto no link. Ela já foi copiada: <strong>cole a mensagem na conversa</strong> do
            WhatsApp.
          </p>
        )}
        {envio?.copia === 'falhou' && (
          <>
            <p>A mensagem ficou longa para ir direto no link. Copie o texto abaixo e cole na conversa do WhatsApp.</p>
            <TextoParaCopiar mensagem={envio.mensagem} />
          </>
        )}
        <p>
          Se o WhatsApp não abriu,{' '}
          <a href={envio?.link} target="_blank" rel="noopener noreferrer" className="font-semibold text-marinho underline">
            abra a conversa por aqui
          </a>
          .
        </p>
      </DialogoConfirmacao>
      <DialogoConfirmacao
        aberto={confirmandoLimpar}
        titulo="Limpar o pedido?"
        confirmar="Limpar pedido"
        aoConfirmar={() => {
          armazemPedido.atualizar(limparItens);
          setConfirmandoLimpar(false);
        }}
        aoFechar={() => setConfirmandoLimpar(false)}
      >
        <p>Os produtos saem do pedido. Os dados da loja continuam salvos para o próximo pedido.</p>
      </DialogoConfirmacao>
    </form>
  );
}
```

- [ ] **Step 5: Implementar a página**

`src/componentes/pedido/PaginaPedido.tsx`:
```tsx
'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { DialogoConfirmacao } from '@/componentes/comum/DialogoConfirmacao';
import { carregarIndice } from '@/lib/busca/carregar-indice';
import type { ProdutoIndice } from '@/lib/conteudo/indice';
import { armazemPedido } from '@/lib/pedido/armazem';
import { removerItem } from '@/lib/pedido/pedido';
import { resumirPedido, type ResumoItem } from '@/lib/pedido/resumo';
import { plural } from '@/lib/texto/plural';
import { EnvioPedido } from './EnvioPedido';
import { ItemDoPedido } from './ItemDoPedido';
import { useHidratado, usePedido, usePedidoPersistente } from './usePedido';

type Props = { whatsapp: string; nomeLoja: string; hrefMontar: string };
type Catalogo = { tipo: 'carregando' } | { tipo: 'pronto'; produtos: ProdutoIndice[] } | { tipo: 'erro' };

const MENSAGEM = 'mt-6 font-mono text-xs uppercase text-cinza';
const BOTAO =
  'inline-flex min-h-12 items-center bg-marinho px-6 text-sm font-extrabold uppercase tracking-wide text-white [font-stretch:80%] hover:bg-marinho/90';

/** Página do pedido (spec §8.7): lista, totais, formulário do lojista e envio. */
export function PaginaPedido({ whatsapp, nomeLoja, hrefMontar }: Props) {
  const hidratado = useHidratado();
  const pedido = usePedido();
  const persistente = usePedidoPersistente();
  const [catalogo, setCatalogo] = useState<Catalogo>({ tipo: 'carregando' });
  const [removendo, setRemovendo] = useState<ResumoItem | null>(null);
  const temItens = pedido.itens.length > 0;

  function carregar() {
    setCatalogo({ tipo: 'carregando' });
    carregarIndice().then(
      (indice) => setCatalogo({ tipo: 'pronto', produtos: indice.produtos }),
      () => setCatalogo({ tipo: 'erro' }),
    );
  }

  useEffect(() => {
    if (temItens) carregar();
  }, [temItens]);

  const avisoMemoria = !persistente && (
    <p className="mt-4 border-l-2 border-caramelo bg-caramelo-claro px-3 py-2 text-sm">
      O pedido não será salvo se você fechar a página.
    </p>
  );

  const carregando = <p className={MENSAGEM}>Carregando o pedido…</p>;
  if (!hidratado) return carregando;
  if (!temItens) {
    return (
      <div className="mt-6">
        {avisoMemoria}
        <p className="mt-4 text-lg">Seu pedido está vazio.</p>
        <Link href={hrefMontar} className={`mt-6 ${BOTAO}`}>
          Montar pedido →
        </Link>
      </div>
    );
  }
  if (catalogo.tipo === 'carregando') return carregando;
  if (catalogo.tipo === 'erro') {
    return (
      <div className="mt-6">
        <p className="text-lg">Não foi possível carregar o catálogo para montar o pedido.</p>
        <button type="button" onClick={carregar} className={`mt-4 ${BOTAO}`}>
          Tentar de novo
        </button>
      </div>
    );
  }

  const itens = resumirPedido(pedido, catalogo.produtos);
  const unidades = itens.reduce((total, item) => total + item.total, 0);

  return (
    <div className="mt-8 grid gap-10 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)] lg:items-start">
      <section aria-labelledby="pedido-produtos">
        <h2 id="pedido-produtos" className="texto-secao text-2xl text-marinho">
          Produtos
        </h2>
        {avisoMemoria}
        <ol className="mt-4 border-t-2 border-marinho">
          {itens.map((resumo) => (
            <ItemDoPedido key={resumo.produto.id} resumo={resumo} aoRemover={() => setRemovendo(resumo)} />
          ))}
        </ol>
        <p className="mt-4 font-mono text-sm uppercase text-marinho">
          {itens.length} {plural(itens.length, 'produto', 'produtos')} · {unidades} un.
        </p>
      </section>
      <section aria-labelledby="pedido-dados" className="border-t-2 border-marinho bg-cartao p-4 sm:p-6">
        <h2 id="pedido-dados" className="texto-secao mb-4 text-2xl text-marinho">
          Dados da loja
        </h2>
        <EnvioPedido itens={itens} lojista={pedido.lojista} whatsapp={whatsapp} nomeLoja={nomeLoja} />
      </section>
      <DialogoConfirmacao
        aberto={removendo !== null}
        titulo={`Remover ${removendo?.produto.nome ?? 'o produto'}?`}
        confirmar="Remover"
        aoConfirmar={() => {
          if (removendo) armazemPedido.atualizar((p) => removerItem(p, removendo.produto.id));
          setRemovendo(null);
        }}
        aoFechar={() => setRemovendo(null)}
      >
        <p>A grade deste produto sai do pedido.</p>
      </DialogoConfirmacao>
    </div>
  );
}
```

`src/app/pedido/page.tsx`:
```tsx
import type { Metadata } from 'next';
import { PaginaPedido } from '@/componentes/pedido/PaginaPedido';
import { obterConteudo } from '@/lib/conteudo/carregar';
import { linhasVisiveis } from '@/lib/conteudo/consultas';
import { metadadosDaPagina } from '@/lib/site/metadados';

export const metadata: Metadata = {
  ...metadadosDaPagina({
    titulo: 'Pedido',
    descricao: 'Revise o pedido de atacado e envie pelo WhatsApp da Real Acessórios.',
    caminho: '/pedido',
    imagem: null,
  }),
  // Página pessoal de cada lojista: não vai para o sitemap nem para a busca do Google.
  robots: { index: false, follow: true },
};

export default function Pedido() {
  const conteudo = obterConteudo();
  const primeira = linhasVisiveis(conteudo).find((l) => !l.emBreve);
  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
      <h1 className="texto-display text-[clamp(2.75rem,7vw,5rem)] text-marinho">Pedido</h1>
      <PaginaPedido
        whatsapp={conteudo.config.loja.whatsapp}
        nomeLoja={conteudo.config.loja.nome}
        hrefMontar={primeira ? `/linha/${primeira.linha.id}` : '/'}
      />
    </div>
  );
}
```

- [ ] **Step 6: Rodar os testes e a checagem de tipos**

Run: `npm test && npm run typecheck`
Expected: 321 testes passando (+13), sem erros de tipo.

- [ ] **Step 7: Rodar o build e conferir a saída**

Run: `npm run build`
Expected: a lista de rotas ganha `○ /pedido`.

Run: `grep -o '<meta name="robots"[^>]*>' out/pedido.html && grep -c '<loc>' out/sitemap.xml`
Expected: `<meta name="robots" content="noindex, follow"/>` e `19`, porque o sitemap continua sem o `/pedido`.

Confira a porta 4173 e rode: `npm run test:e2e`
Expected: 53 testes passando.

- [ ] **Step 8: Commit**

```bash
git add src/componentes/pedido/ src/app/pedido/
git commit -m "feat: página /pedido com formulário do lojista e envio pelo WhatsApp"
```

---

### Task 13: Fluxo do lojista ponta a ponta, reconciliação, axe e celular

**Files:**
- Create: `e2e/apoio-pedido.ts`
- Create: `e2e/pedido.spec.ts`
- Modify: `e2e/celular.spec.ts`

**Interfaces:**
- Consumes: tudo das Tarefas 1 a 12.
- Produces: a cobertura ponta a ponta pedida pelo spec §14:
  - o lojista, no computador e no celular: início → produto → grade → pedido → texto da mensagem e URL do `wa.me`;
  - persistência;
  - troca de layout;
  - reconciliação;
  - axe na página do pedido (o axe da página de produto já roda em `produto.spec.ts`, agora com a grade);
  - `/pedido` em 320 px.

**Regras:**
- **O WhatsApp não abre de verdade:** `interceptarSaidas` troca `window.open` e `navigator.clipboard` por versões que só registram, num `addInitScript`.
- **Data fixa e fuso:** `page.clock.setFixedTime` e `test.use({ timezoneId: 'America/Sao_Paulo' })` fixam "Gerado em 01/10/2026 14:32".
- **Hidratação:** cada página recém-carregada espera um sinal antes da primeira interação:
  - `preencherAteValer` (o `fill` é idempotente);
  - o "Pedido, N produtos" do cabeçalho;
  - a planilha visível.
- **Fluxo no computador:** usa o teclado da planilha de verdade (Enter, setas, Tab, Backspace e digitar por cima de um valor).
- **Fluxo no celular:** usa as faixas da sanfona.
- **Mensagem esperada:** é a do spec §8.7, com os três produtos.

- [ ] **Step 1: Escrever o apoio e os testes do pedido**

`e2e/apoio-pedido.ts`:
```ts
import AxeBuilder from '@axe-core/playwright';
import { expect, type Locator, type Page } from '@playwright/test';

export type ItemSalvo = { produtoId: string; nome: string; quantidades: Record<string, number> };

/** Grava um pedido no localStorage antes da primeira página carregar (uma vez por aba, para sobreviver a recargas). */
export async function semearPedido(page: Page, itens: ItemSalvo[]) {
  const pedido = { versao: 1, itens, lojista: { loja: '', cnpj: '', cidade: '', uf: '', comprador: '', observacoes: '' } };
  await page.addInitScript((salvo) => {
    if (sessionStorage.getItem('pedido-semeado')) return;
    sessionStorage.setItem('pedido-semeado', 'sim');
    localStorage.setItem('ra-pedido-v1', salvo);
  }, JSON.stringify(pedido));
}

type Registro = { __abertos: string[]; __copiado: string | null };

/** window.open e a área de transferência só registram o que receberam: o WhatsApp não abre de verdade. */
export async function interceptarSaidas(page: Page) {
  await page.addInitScript(() => {
    const registro = window as unknown as Registro;
    registro.__abertos = [];
    registro.__copiado = null;
    window.open = ((url?: string | URL) => {
      registro.__abertos.push(String(url));
      return null;
    }) as typeof window.open;
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: {
        writeText: async (texto: string) => {
          registro.__copiado = texto;
        },
      },
    });
  });
}

export function linksAbertos(page: Page): Promise<string[]> {
  return page.evaluate(() => (window as unknown as Registro).__abertos);
}

/**
 * Preenche e confere. Numa página recém-carregada, o React pode ainda não ter hidratado e descartar o valor: repete
 * até a confirmação aparecer. `fill` grava o valor inteiro, então repetir não soma nada.
 */
export async function preencherAteValer(campo: Locator, valor: string, confirmacao: Locator) {
  await expect(async () => {
    await campo.fill(valor);
    await expect(confirmacao).toBeVisible({ timeout: 1000 });
  }).toPass();
}

export async function semViolacoesGraves(page: Page) {
  const resultado = await new AxeBuilder({ page }).analyze();
  const graves = resultado.violations.filter((v) => v.impact === 'serious' || v.impact === 'critical');
  expect(graves.map((v) => `${v.id}: ${v.help}`)).toEqual([]);
}
```

`e2e/pedido.spec.ts`:
```ts
import { expect, test, type Locator, type Page } from '@playwright/test';
import { interceptarSaidas, linksAbertos, preencherAteValer, semearPedido, semViolacoesGraves } from './apoio-pedido';

const CINTO = 'Cinto para Carpinteiro Rebitado em Couro Vermelho';
const COLEIRA = 'Coleira Dupla de Polipropileno';
const COLEIRA_COURO = 'Coleira de Couro Natural Atanado sem Destorcedor';

const MENSAGEM = [
  '*PEDIDO · Real Acessórios*',
  'Gerado em 01/10/2026 14:32 pelo catálogo online',
  'Loja: Pet Shop Exemplo Ltda · CNPJ 11.222.333/0001-81',
  'Cidade: Chapecó/SC · Comprador: Maria',
  '',
  `*1) ${CINTO}* (Ref. 1690)`,
  'Quantidade: 6 un.',
  '',
  `*2) ${COLEIRA}*`,
  'Nº 05 (Ref. 1596): Preto 10 · Vermelho 5',
  'Nº 06 (Ref. 1597): Preto 10 · Azul 6',
  'Nº 08 (Ref. 1599): Rosa 4',
  'Subtotal: 35 un.',
  '',
  `*3) ${COLEIRA_COURO}* (Ref. 12)`,
  'Nº 08: 4 un.',
  'Subtotal: 4 un.',
  '',
  '*Total: 45 un. em 3 produtos*',
  'Obs.: entregar junto com o pedido anterior',
].join('\n');

const gradeDe = (page: Page) => page.getByRole('region', { name: 'Grade de pedido' });

/** Computador: a planilha com o teclado (Enter, setas, Tab, Backspace e digitar por cima). */
async function montarColeiraNaPlanilha(page: Page, grade: Locator) {
  const planilha = grade.getByRole('table', { name: 'Planilha: Tamanho × Cor' });
  const celula = (nome: string) => planilha.getByRole('textbox', { name: nome, exact: true });
  await celula('Nº 05, Preto').click();
  await page.keyboard.type('10');
  await page.keyboard.press('Enter');
  await expect(celula('Nº 06, Preto')).toBeFocused();
  await page.keyboard.type('10');
  for (let i = 0; i < 3; i += 1) await page.keyboard.press('ArrowRight');
  await expect(celula('Nº 06, Azul')).toBeFocused();
  await page.keyboard.type('8');
  await page.keyboard.press('ArrowUp');
  await page.keyboard.press('ArrowRight');
  await expect(celula('Nº 05, Vermelho')).toBeFocused();
  await page.keyboard.type('5');
  await page.keyboard.press('Tab');
  await expect(celula('Nº 05, Lilás')).toBeFocused();
  await celula('Nº 08, Rosa').click();
  await page.keyboard.type('7');
  await page.keyboard.press('Backspace');
  await expect(celula('Nº 08, Rosa')).toHaveValue('');
  await page.keyboard.type('4');
  // Clicar numa célula preenchida e digitar substitui o valor (8 → 6).
  await celula('Nº 06, Azul').click();
  await page.keyboard.type('6');
  await expect(celula('Nº 06, Azul')).toHaveValue('6');
}

/** Celular: a sanfona, uma faixa por cor. */
async function montarColeiraNaSanfona(grade: Locator) {
  const faixa = (cor: string) => grade.getByRole('button', { name: new RegExp(`^${cor},`) });
  const campo = (nome: string) => grade.getByRole('textbox', { name: nome, exact: true });
  await expect(faixa('Preto')).toHaveAttribute('aria-expanded', 'true');
  await campo('Nº 05, Preto').fill('10');
  await campo('Nº 06, Preto').fill('10');
  await expect(faixa('Preto')).toHaveAccessibleName('Preto, 20 un.');
  await faixa('Vermelho').click();
  await campo('Nº 05, Vermelho').fill('5');
  await faixa('Azul').click();
  await campo('Nº 06, Azul').fill('5');
  await grade.getByRole('button', { name: 'Aumentar Nº 06, Azul' }).click();
  await expect(campo('Nº 06, Azul')).toHaveValue('6');
  await faixa('Rosa').click();
  await campo('Nº 08, Rosa').fill('4');
}

test.describe('pedido do lojista', () => {
  test.use({ timezoneId: 'America/Sao_Paulo' });

  test('início → grade de três produtos → pedido → mensagem e link do WhatsApp', async ({ page, isMobile }) => {
    await page.clock.setFixedTime(new Date('2026-10-01T14:32:00-03:00'));
    await interceptarSaidas(page);

    // Início → Linha Profissional → cinto sem eixos.
    await page.goto('/');
    await page.getByRole('link', { name: 'Montar pedido →' }).click();
    await expect(page).toHaveURL(/\/linha\/profissional$/);
    await page.getByRole('article').filter({ hasText: CINTO }).getByRole('link', { name: '+ Adicionar' }).click();
    await expect(page).toHaveURL(/\/p\/cinto-para-carpinteiro-rebitado-em-couro-vermelho-escuro#grade$/);
    let grade = gradeDe(page);
    const adicionarCinto = grade.getByRole('button', { name: 'Adicionar ao pedido (6 un.)' });
    await preencherAteValer(grade.getByRole('textbox', { name: 'Quantidade' }), '6', adicionarCinto);
    await adicionarCinto.click();
    await expect(grade.getByRole('status')).toContainText('Adicionado ✓');
    await expect(page.getByRole('link', { name: 'Pedido, 1 produto', exact: true })).toBeVisible();

    // Coleira de polipropileno: planilha no computador, sanfona no celular.
    await page.goto('/p/coleira-dupla-de-polipropileno');
    await expect(page.getByRole('link', { name: 'Pedido, 1 produto', exact: true })).toBeVisible(); // hidratou
    grade = gradeDe(page);
    if (isMobile) await montarColeiraNaSanfona(grade);
    else await montarColeiraNaPlanilha(page, grade);
    await grade.getByRole('button', { name: 'Adicionar ao pedido (35 un.)' }).click();
    await expect(grade.getByRole('button', { name: 'Atualizar pedido' })).toBeDisabled();

    // Coleira de couro com um eixo: Nº 08 pelo botão "+".
    await page.goto('/p/coleira-de-couro-natural-sem-destorcedor');
    await expect(page.getByRole('link', { name: 'Pedido, 2 produtos', exact: true })).toBeVisible(); // hidratou
    grade = gradeDe(page);
    for (let i = 0; i < 4; i += 1) await grade.getByRole('button', { name: 'Aumentar Nº 08' }).click();
    await grade.getByRole('button', { name: 'Adicionar ao pedido (4 un.)' }).click();

    // Página do pedido.
    await page.getByRole('link', { name: 'Pedido, 3 produtos', exact: true }).click();
    await expect(page).toHaveURL(/\/pedido$/);
    await expect(page.getByRole('heading', { level: 3 })).toHaveText([CINTO, COLEIRA, COLEIRA_COURO]);
    await expect(page.getByText('3 produtos · 45 un.')).toBeVisible();
    await page.getByRole('textbox', { name: 'Nome da loja ou razão social' }).fill('Pet Shop Exemplo Ltda');
    await page.getByRole('textbox', { name: /^CNPJ/ }).fill('11.222.333/0001-81');
    await page.getByRole('textbox', { name: 'Cidade' }).fill('Chapecó');
    await page.getByRole('combobox', { name: 'UF' }).selectOption('SC');
    await page.getByRole('textbox', { name: 'Comprador' }).fill('Maria');
    await page.getByRole('textbox', { name: /^Observações/ }).fill('entregar junto com o pedido anterior');
    await page.getByRole('button', { name: 'Enviar pelo WhatsApp' }).click();

    await expect.poll(() => linksAbertos(page)).toEqual([`https://wa.me/554935552636?text=${encodeURIComponent(MENSAGEM)}`]);
    const dialogo = page.getByRole('dialog', { name: 'Conseguiu enviar?' });
    await dialogo.getByRole('button', { name: 'Sim, limpar pedido' }).click();
    await expect(page.getByText('Seu pedido está vazio.')).toBeVisible();
    await expect(page.getByRole('link', { name: 'Pedido, vazio' })).toBeVisible();
  });

  test('o pedido e os dados da loja sobrevivem a uma recarga, e a grade começa pelo pedido', async ({ page }) => {
    await page.goto('/p/cinto-para-carpinteiro-rebitado-em-couro-vermelho-escuro');
    const grade = gradeDe(page);
    const adicionar = grade.getByRole('button', { name: 'Adicionar ao pedido (3 un.)' });
    await preencherAteValer(grade.getByRole('textbox', { name: 'Quantidade' }), '3', adicionar);
    await adicionar.click();
    await page.reload();
    await expect(page.getByRole('link', { name: 'Pedido, 1 produto', exact: true })).toBeVisible();
    await expect(grade.getByRole('textbox', { name: 'Quantidade' })).toHaveValue('3');
    await expect(grade.getByRole('button', { name: 'Atualizar pedido' })).toBeDisabled();

    await page.goto('/pedido');
    await page.getByRole('textbox', { name: 'Comprador' }).fill('Maria');
    await page.reload();
    await expect(page.getByRole('textbox', { name: 'Comprador' })).toHaveValue('Maria');
  });

  test('trocar de layout preserva o que foi digitado e ainda não foi adicionado', async ({ page, isMobile }) => {
    test.skip(isMobile, 'a troca parte da planilha do computador');
    await page.goto('/p/coleira-dupla-de-polipropileno');
    const grade = gradeDe(page);
    const planilha = grade.getByRole('table', { name: 'Planilha: Tamanho × Cor' });
    await expect(planilha).toBeVisible(); // a planilha só aparece depois da hidratação
    await planilha.getByRole('textbox', { name: 'Nº 05, Azul', exact: true }).fill('12');
    await page.setViewportSize({ width: 600, height: 900 });
    await expect(planilha).toHaveCount(0);
    await expect(grade.getByRole('button', { name: 'Azul, 12 un.' })).toHaveAttribute('aria-expanded', 'true');
    await expect(grade.getByRole('textbox', { name: 'Nº 05, Azul', exact: true })).toHaveValue('12');
    await page.setViewportSize({ width: 1280, height: 900 });
    await expect(planilha.getByRole('textbox', { name: 'Nº 05, Azul', exact: true })).toHaveValue('12');
    await expect(grade.getByRole('button', { name: 'Adicionar ao pedido (12 un.)' })).toBeEnabled();
  });

  test('pedido salvo com produto que saiu do catálogo e combinação inválida é corrigido ao abrir o site', async ({ page }) => {
    await semearPedido(page, [
      { produtoId: 'guia-antiga', nome: 'Guia Antiga', quantidades: { _: 3 } },
      { produtoId: 'coleira-dupla-de-polipropileno', nome: COLEIRA, quantidades: { 'n-05|preto': 10, 'n-05|laranja': 2, 'n-99|preto': 1 } },
    ]);
    await page.goto('/linha/pet');
    const aviso = page.getByRole('status').filter({ hasText: 'Atualizamos seu pedido' });
    await expect(aviso).toContainText('Guia Antiga foi removido porque saiu do catálogo.');
    await expect(aviso).toContainText(`${COLEIRA}: 2 variações saíram do catálogo.`);
    await expect(page.getByRole('link', { name: 'Pedido, 1 produto', exact: true })).toBeVisible();
    const cartao = page.getByRole('article').filter({ hasText: COLEIRA });
    await expect(cartao.getByText('No pedido · 10 un.')).toBeVisible();
    const salvo = await page.evaluate(() => JSON.parse(localStorage.getItem('ra-pedido-v1') ?? 'null'));
    expect(salvo.itens).toEqual([{ produtoId: 'coleira-dupla-de-polipropileno', nome: COLEIRA, quantidades: { 'n-05|preto': 10 } }]);
    await aviso.getByRole('button', { name: 'Fechar' }).click();
    await expect(aviso).toHaveCount(0);
  });

  test('a página do pedido passa no axe, com itens e com os erros do formulário à vista', async ({ page }) => {
    await semearPedido(page, [
      { produtoId: 'cinto-para-carpinteiro-rebitado-em-couro-vermelho-escuro', nome: CINTO, quantidades: { _: 6 } },
      { produtoId: 'coleira-dupla-de-polipropileno', nome: COLEIRA, quantidades: { 'n-05|preto': 10, 'n-06|azul': 6 } },
    ]);
    await page.goto('/pedido');
    await expect(page.getByRole('heading', { level: 3 })).toHaveText([CINTO, COLEIRA]);
    await semViolacoesGraves(page);
    await page.getByRole('button', { name: 'Enviar pelo WhatsApp' }).click();
    // O Next também tem um role="alert" (o anunciador de rotas): filtra pelo texto.
    await expect(page.getByRole('alert').filter({ hasText: 'Confira os campos destacados.' })).toBeVisible();
    await expect(page.getByRole('textbox', { name: 'Nome da loja ou razão social' })).toBeFocused();
    await semViolacoesGraves(page);
  });
});
```

- [ ] **Step 2: Estender os testes do celular**

Em `e2e/celular.spec.ts`:
- acrescente, depois do import do Playwright:
  ```ts
  import { semearPedido } from './apoio-pedido';
  ```
- acrescente `'/pedido',` no fim da lista de rotas do laço de 320 e 360 px (depois da rota do cinto para eletricista);
- acrescente no fim do `describe('celular')`:
  ```ts
    test('o pedido com itens cabe em 320 px e os controles têm alvo de pelo menos 44 px', async ({ page }) => {
      await semearPedido(page, [
        {
          produtoId: 'coleira-dupla-de-polipropileno',
          nome: 'Coleira Dupla de Polipropileno',
          quantidades: { 'n-05|preto': 10, 'n-05|vermelho': 5, 'n-06|azul': 6 },
        },
        {
          produtoId: 'cinto-para-eletricista-em-couro-atanado-cor-pinhao-com-cinta-de-polipropileno',
          nome: 'Cinto para Eletricista',
          quantidades: { _: 2 },
        },
      ]);
      await page.setViewportSize({ width: 320, height: 740 });
      await page.goto('/pedido');
      await expect(page.getByRole('heading', { level: 3 })).toHaveCount(2);
      const rolagem = await page.evaluate(() => document.documentElement.scrollWidth);
      expect(rolagem).toBeLessThanOrEqual(320);
      const alvos = [
        page.getByRole('link', { name: 'Editar grade de Coleira Dupla de Polipropileno' }),
        page.getByRole('button', { name: 'Remover Coleira Dupla de Polipropileno do pedido' }),
        page.getByRole('textbox', { name: 'Cidade' }),
        page.getByRole('combobox', { name: 'UF' }),
        page.getByRole('button', { name: 'Enviar pelo WhatsApp' }),
        page.getByRole('button', { name: 'Copiar pedido' }),
        page.getByRole('button', { name: 'Limpar pedido' }),
      ];
      for (const alvo of alvos) {
        const caixa = await alvo.boundingBox();
        const nome = (await alvo.getAttribute('aria-label')) ?? (await alvo.innerText());
        expect(caixa?.height ?? 0, nome).toBeGreaterThanOrEqual(44);
        expect(caixa?.width ?? 0, nome).toBeGreaterThanOrEqual(44);
      }
    });
  ```

- [ ] **Step 3: Rodar a suíte completa**

Run: `npm test && npm run typecheck`
Expected: 321 testes unitários e de componentes passando, em 66 arquivos, sem erros de tipo.

Run: `npm run build`
Expected:
- `Conteúdo válido: 16 produtos, 12 aviso(s).` → `Imagens prontas: 16 foto(s).` → o aviso de `SITE_URL` → `Índices prontos: catalogo.json com 16 produtos e versao.json.`;
- o `next build` termina, listando `/`, `/linha/[linha]`, `/p/[id]` (16 caminhos), `/pedido`, `/sitemap.xml` e `/robots.txt`.

Confira a porta 4173 (Global Constraints) e rode: `npm run test:e2e`
Expected: 65 testes passando e 29 pulados (os de um aparelho só).

Se o fluxo do lojista falhar logo na primeira interação de uma página, o motivo é quase sempre a hidratação. Use o `preencherAteValer` ou espere o "Pedido, N produtos" do cabeçalho; não aumente timeouts.

- [ ] **Step 4: Conferência visual**

Run: `npm run servir` e abra `http://localhost:4173` no navegador, em largura de desktop e com a emulação de celular (360 px) do DevTools.

Compare com `docs/superpowers/specs/referencias/grade-hibrida.png`:
- `/p/coleira-dupla-de-polipropileno` no desktop:
  - a planilha tem as amostras de cor no cabeçalho, a coluna Medida e as células preenchidas em `caramelo-claro`;
  - "Total desta grade" fica na barra presa ao pé da seção, com o botão caramelo à direita;
  - Tab, setas e Enter andam pelas células.
- O mesmo produto no celular:
  - a faixa Preto aparece aberta, com os botões − e + de 44 px;
  - as faixas fechadas mostram "—" ou "N UN.";
  - a barra com o total e o botão fica presa no pé da tela enquanto a grade está à vista.
- `/p/coleira-dupla-de-polipropileno?ref=1597`: a linha Nº 06 aparece destacada na tabela de medidas (centralizada) e na grade.
- Depois de adicionar produtos:
  - o botão "Pedido" do cabeçalho mostra o número de produtos;
  - os cartões de `/linha/pet` mostram "No pedido · N un.".
- `/pedido`:
  - a lista fica à esquerda e "Dados da loja" à direita (no celular, empilhados);
  - enviar com campos vazios mostra os erros em caramelo e foca o primeiro.
- No DevTools, em Application → Local Storage, troque `ra-pedido-v1` por `{` e recarregue. O site abre com o pedido vazio, sem erro no console.

- [ ] **Step 5: Commit**

```bash
git add e2e/
git commit -m "test: fluxo do lojista ponta a ponta, reconciliação, axe e pedido no celular"
```

---

## Ao final da fase

- O `npm run build` gera o site estático com a grade de pedido nas 16 páginas de produto e a página `/pedido` (fora do sitemap, com `noindex`).
- **O lojista:**
  - monta a grade no computador (planilha com teclado) ou no celular (sanfona);
  - vê o pedido no cabeçalho e nos cartões;
  - revisa em `/pedido` e envia pelo WhatsApp com a mensagem do spec §8.7.
- O pedido fica no `localStorage` (`ra-pedido-v1`) e é reconciliado com o `catalogo.json` a cada página.
- Os testes unitários, de componentes e ponta a ponta (desktop e celular, com axe) passam.
- **Próximo plano (fase 4):** geração dos PDFs no build (meio a meio, completo e por linha), o campo `pdfs` do `catalogo.json` e o menu "PDF ↓". Veja as "Notas para as próximas fases" no topo deste plano.
