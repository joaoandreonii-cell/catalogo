# Fase 8c: histórico e repetir pedido (Plano de implementação)

> **Para agentes:** SUB-SKILL OBRIGATÓRIA: use superpowers:subagent-driven-development (recomendado) ou superpowers:executing-plans para implementar este plano tarefa por tarefa. Os passos usam caixas (`- [ ]`) para acompanhar.

**Objetivo:** o pedido que o cliente manda pelo WhatsApp fica guardado, e ele o vê e o repete:
- **Ao enviar:** o WhatsApp abre na hora, como hoje, e o site grava uma cópia do pedido em segundo plano, com os valores calculados no servidor. Se a gravação falha, o site avisa e tenta de novo.
- **Em Minha conta:** a seção "Seus pedidos" lista os pedidos (20 por página), abre a cópia de cada um e tem o botão "Repetir este pedido".
- **No painel:** a lista de clientes mostra o "Último pedido" de cada um, e a ficha, quantos pedidos ele tem.
- **Ao excluir um cliente** (pelo painel ou pela própria conta), os pedidos dele somem junto.

A área do cliente continua **desligada no ar** até o último passo da seção 11.4 de `docs/operacao.md`. Este plano não liga nada: no fim, guia o João a ligar a área na ordem de sempre (banco, Resend com o DNS, chave pública) e a conferir tudo com e-mails reais.

**Arquitetura:**
- **Banco:** a versão 3 do esquema cria a tabela `pedidos`. O número do pedido é o `AUTOINCREMENT` do D1: sequencial da loja inteira e nunca volta. O identificador gerado no navegador é único por cliente e evita duplicar o reenvio.
- **Servidor:** `POST /api/cliente/pedidos` confere os itens contra o `catalogo.json` do próprio deploy (lido pelo `ASSETS` das Pages Functions), calcula os valores com os preços da categoria da sessão (as contas de `src/lib/pedido/valores.ts`, da 8b3) e grava a cópia. `GET /api/cliente/historico` e `GET /api/cliente/pedido` entregam a lista e a cópia, só do cliente da sessão.
- **Navegador:** o clique de "Enviar pelo WhatsApp" continua síncrono: abre o WhatsApp e só então dispara a gravação (`fetch` com `keepalive`), sem esperar e sem mostrar erro. O que o navegador lembra do envio (`pc-envios-v1`) são só produtos e quantidades, nunca preço.
- **Tudo funciona com D1, Resend e Turnstile de mentira** nos testes e no servidor local dos ponta a ponta.

**Tecnologias:**
- Next.js 16 (export estático), React 19 e Tailwind 4;
- Vitest 5 com Testing Library, e Playwright 1.63 com axe;
- `node:sqlite`, do Node 24, só nos testes e no painel local.

Nada é instalado.

**Spec:** [docs/superpowers/specs/2026-10-22-fase-8-area-do-cliente-design.md](../specs/2026-10-22-fase-8-area-do-cliente-design.md):
- **§8** (a fase 8c), §7.7 (o site para quem está logado), §7.9 (excluir apaga tudo), §6.6 e §9 (nada vaza), §7.14 e §12, item 16 (o número do pedido não vai na mensagem do WhatsApp);
- **§8.1:** os detalhes decididos neste plano, conferidos num protótipo.

O João aprovou a spec em 22/10/2026 e pediu o mínimo de intervenção.

## Restrições globais

- **Idioma e estilo:** textos de tela, comentários, nomes, testes e commits em português do Brasil, no estilo do código vizinho.
- **Nenhuma dependência nova:** `package.json` e `package-lock.json` não mudam.
  - As Functions não carregam pacotes de fora, nem o zod: `src/lib/api/independencia.test.ts` confere isso (os 24 arquivos de `functions/api/`).
  - O D1 de mentira avisa "ExperimentalWarning: SQLite…" nos testes: é esperado.
- **A área do cliente continua desligada no ar.** O que liga o "Entrar" é a variável `NEXT_PUBLIC_TURNSTILE_SITE_KEY` no build da Cloudflare, o último passo da seção 11.4, que é do João. O build de teste (`npm run build:teste`) liga a área com a chave de mentira `teste-local`.
- **O esquema do banco só cresce:** a versão 3 entra no fim de `MIGRACOES`; as versões 1 e 2 já foram ao ar e nunca mudam (um teste confere o texto da 1).
- **O clique do WhatsApp continua síncrono:** nada que o histórico faz atrasa, bloqueia ou mostra erro no clique. A gravação sai logo depois de `window.open`, sem `await` antes.
- **Nenhuma resposta do cliente diz a categoria** (spec §3, anti-metas): nem as rotas novas, nem a cópia guardada, nem as telas. Os testes conferem a ausência de "lojista", "atacado" e "categoria".
- **Nenhum preço no navegador:** o que o site lembra dos envios (`pc-envios-v1`) tem só produtos, quantidades e observações. A guarda `src/lib/clientes/sem-preco-no-navegador.test.ts` ganha esse arquivo na lista de quem pode usar o armazenamento.
- **A guarda `src/lib/precos/isolamento.test.ts` continua valendo:** nenhum código do site importa `lib/precos/` nem abre `precos.json`. As contas do pedido (`src/lib/pedido/valores.ts`) já servem ao servidor sem isso.
- **`content/` não muda.**
- **Barra invertida:** arquivo com regex ou `\n` se edita com a ferramenta de edição de arquivos, nunca com `sed` ou `node -e` no Bash, porque as barras se perdem. Heredoc grande no Bash também falha ("unexpected EOF"): texto longo vai por Write. Os blocos `diff` deste plano entram com `git apply`. No Bash, nunca rode `python` sem arquivo: ele trava.
- **Tipos:** rode `npx tsc --noEmit` ao fim de toda tarefa, e de novo depois de editar um e2e (o `next build` confere os tipos de `e2e/`).
- **A suíte inteira ao fim de toda tarefa** (`npx vitest run`), não só os arquivos que ela mexeu: guardas e contagens de documentos só aparecem assim.
- **Testes e carga da máquina:**
  - Não rode duas suítes ao mesmo tempo.
  - Os e2e rodam sempre com `--workers=4`.
  - Se um teste falhar por tempo, com `ERR_ABORTED` ou com `net::ERR_NETWORK_IO_SUSPENDED`, rode o arquivo dele de novo, sozinho. No protótipo, um teste de preços do e2e do painel ficou em "Carregando o pedido…" por 5 s com a máquina ocupada e passou na rodada seguinte.
  - O e-mail de uma conta de teste só pode pedir **5 códigos por hora** (spec §7.6): por isso os e2e cadastram clientes novos pelo painel, cada um com o seu e-mail.
- **O `npm run conferir`** passa de 16 para **17 conferências** (Task 9).
- **Merge na `main` e `git push` só com o OK do João:** o push publica o site.
- **O agente nunca cria conta, banco, chave nem segredo,** e nunca recebe senha, chave ou código.

## Foco da revisão

1. **Não duplicar e não perder pedido.** O mesmo identificador do mesmo cliente nunca grava duas vezes, nem com dois envios ao mesmo tempo e com a latência do D1 de verdade; o número não pula (o `UPDATE` vem antes do `INSERT`); uma gravação que falha fica pendente por 24 horas e é tentada de novo com o mesmo identificador; só a conta que enviou a repete. São os testes de `pedidos-no-banco.test.ts` (Task 1), `pedidos-do-cliente.test.ts` (Tasks 2 e 3), `envios.test.ts` e `gravar-no-historico.test.ts` (Task 5), `AvisoDoHistorico.test.tsx` e `PaginaPedido.test.tsx` (Task 6) e o e2e da gravação que falha (Task 8).
2. **O clique continua síncrono.** A gravação sai antes de qualquer espera, depois de `window.open`, e uma falha não chega a quem clicou. São os testes "manda o pedido na hora…" (`gravar-no-historico.test.ts`), "grava no histórico uma vez, no mesmo clique…" (`EnvioPedido.test.tsx`) e "enviar grava o pedido no histórico logo depois de abrir o WhatsApp…" (`PaginaPedido.test.tsx`).
3. **Preço e categoria só no servidor.** O navegador manda só produtos, quantidades e observações; qualquer `preco`, `precos` ou `categoria` no corpo é ignorado; o Atacado grava com os preços de Atacado; nenhuma resposta nem cópia diz a categoria; o navegador não guarda preço. São os testes "o Atacado grava com os preços de Atacado…" (Task 2), `copia.test.ts` (Task 1), `envios.test.ts` e `sem-preco-no-navegador.test.ts` (Task 5), `SeusPedidos.test.tsx` (Task 7).
4. **Cada cliente só vê o que é dele.** O número de outro cliente é igual a um que não existe (404, a mesma resposta); o cookie do painel e uma sessão bloqueada não abrem nada; os envios pendentes de uma conta não aparecem para outra. São os testes de `pedidos-do-cliente.test.ts` (Task 3) e `envios.test.ts` (Task 5).
5. **Excluir apaga tudo, e o número não volta.** Pelo painel e pela própria conta, na mesma transação. São os testes de `clientes-no-banco.test.ts` (Task 1) e "excluir o cliente apaga os pedidos dele" (Task 3).
6. **Repetir.** Pergunta antes de substituir; usa o catálogo de hoje e diz o que saiu; se nada do pedido está mais no catálogo, não mexe no pedido atual; não leva as observações nem mexe nos dados digitados. São os testes de `SeusPedidos.test.tsx` (Task 7) e o e2e do Lojista (Task 8).
7. **O que o teste não vê (confira na seção 11.6, com o D1 de verdade):** `INSERT … RETURNING` e `UPDATE … RETURNING` rodam no D1 de verdade como no de mentira (o SQLite do Node); o `ASSETS` entrega o `catalogo.json` no Pages de verdade (conferido no runtime local do Pages, Task 2, passo 5); e os valores da cópia são os do momento da gravação, que podem diferir dos da mensagem se um preço mudou nos minutos entre abrir o pedido e enviar.

---

## Antes de começar

- [ ] Atualize a `main`, confira o que entrou desde o plano e crie a branch:

```bash
cd "C:/APPs/PACCE COLEIRAS/catalogo"
git switch main
git fetch
git pull --ff-only
git log --oneline c3aaa00..HEAD
git switch -c fase-8c-historico-e-repetir-pedido
```

Esperado: depois de `c3aaa00` (a 8b3 no ar), só commits de documentação (a seção 11.2 do `operacao.md` e este plano). O plano foi conferido sobre `8ab21d7`. Se aparecer um commit de código, leia o que ele muda antes de seguir: os `diff` deste plano podem não entrar.

- [ ] Rode o ponto de partida:

```bash
npx tsc --noEmit
npx vitest run
```

Esperado: `tsc` sem saída; `Test Files  200 passed (200)` e `Tests  1896 passed (1896)`.

---

### Task 1: a tabela `pedidos`, a cópia do pedido e a exclusão que leva os pedidos junto

O banco e a forma da cópia, sem rota nem tela ainda:
- **A versão 3 do esquema** cria `pedidos`: `numero` (`AUTOINCREMENT`, da loja inteira, nunca volta), `cliente_id`, `identificador` (único por cliente), data, unidades, total em centavos (nulo quando nada tem preço), "sem preço" e a cópia em JSON. As versões 1 e 2 não mudam.
- **A cópia** (`CopiaDoPedido`) é o que o histórico mostra: para cada produto, o nome, a REF, as quantidades por célula (é com elas que "Repetir" monta o pedido) e as linhas com preço unitário e valor (`null` é "sob consulta"), mais os subtotais, o total e as observações. Nunca a categoria. Reaproveita os tipos de `valores.ts` (8b3).
- **Gravar sem pular número:** o mesmo identificador do mesmo cliente grava por cima, com o mesmo número. A gravação faz `UPDATE … RETURNING` primeiro e só então `INSERT`, porque num teste no SQLite um `INSERT … ON CONFLICT DO UPDATE` gasta um número a cada reenvio (o pedido seguinte virava o nº 3). Dois envios ao mesmo tempo ficam num pedido só: quem perde a corrida cai no `UNIQUE` e atualiza.
- **Excluir apaga os pedidos** na mesma transação das sessões e dos códigos (exclusões explícitas: não dependem do `ON DELETE CASCADE`, e o teste desliga as chaves estrangeiras do banco de mentira para provar isso: uma mutação que tirava a exclusão passava, porque o SQLite do Node faz a cascata sozinho).

**Arquivos:**
- Criar: `src/lib/pedido/copia.ts`, `src/lib/api/pedidos-no-banco.ts`
- Modificar: `src/lib/api/banco.ts`, `src/lib/api/tipos.ts`, `src/lib/api/clientes-no-banco.ts`
- Testes: criar `src/lib/pedido/copia.test.ts`, `src/lib/api/pedidos-no-banco.test.ts`; modificar `src/lib/api/banco.test.ts`, `src/lib/api/clientes-no-banco.test.ts`

**Interfaces:**
- Consome (8b1 a 8b3): `inserirCliente`, `apagarCliente`, `criarD1Falso`, `prepararBanco`; `valorizarPedido`, `ItemValorizado`, `LinhaValorizada` e `Total` (`valores.ts`); `resumirItem` (`resumo.ts`); `ItemPedido` (`pedido.ts`).
- Produz:
  - `MIGRACOES[2]` (a versão 3);
  - `VERSAO_DA_COPIA`, `CopiaDoItem`, `CopiaDoPedido`, `copiarPedido({ itens, valorizados, total, observacoes })` e `itensDaCopia(copia)` (`copia.ts`);
  - `PedidoParaGravar`, `PedidoGravado`, `ResumoDoPedido`, `PaginaDePedidos`, `PedidoDoHistorico` e `PedidosDoCliente` (`tipos.ts`);
  - `gravarPedido(db, { clienteId, identificador, enviadoEm, copia }): Promise<number>`, `listarPedidos(db, clienteId, pagina): Promise<PaginaDePedidos>`, `obterPedido(db, clienteId, numero): Promise<PedidoDoHistorico | null>`, `pedidosDosClientes(db): Promise<Record<string, PedidosDoCliente>>` e `PEDIDOS_POR_PAGINA` (`pedidos-no-banco.ts`).

- [ ] **Passo 1: escreva os testes**

Crie `src/lib/pedido/copia.test.ts`:

````ts
import { describe, expect, it } from 'vitest';
import type { PrecosDoCliente } from '../api/tipos';
import { conteudoExemplo } from '../conteudo/exemplo';
import { gerarCatalogo } from '../conteudo/indice';
import { copiarPedido, itensDaCopia, VERSAO_DA_COPIA, type CopiaDoPedido } from './copia';
import type { ItemPedido } from './pedido';
import { resumirItem } from './resumo';
import { valorizarPedido } from './valores';

const produtos = gerarCatalogo(conteudoExemplo(), '2026-11-03T12:00:00.000Z').produtos;

// O Nº 04 não tem preço ("sob consulta"); o Nº 99 não existe na grade e a cópia o deixa de fora.
const coleira: ItemPedido = { produtoId: 'coleira-teste', nome: 'Coleira Teste', quantidades: { 'n-02|preto': 10, 'n-03|azul': 5, 'n-04|azul': 2, 'n-99|preto': 3 } };
const cinto: ItemPedido = { produtoId: 'cinto-teste', nome: 'Cinto Teste', quantidades: { _: 6 } };
const PRECOS: PrecosDoCliente = { 'coleira-teste': { 'n-02': 780, 'n-03': 820 }, 'cinto-teste': { _: 8900 } };

/** O que o servidor faz: resume os itens contra o catálogo, valoriza com os preços do cliente e copia. */
function copiaDe(itens: ItemPedido[], observacoes = ''): CopiaDoPedido {
  const resumos = itens.flatMap((item) => {
    const produto = produtos.find((p) => p.id === item.produtoId);
    const resumo = produto && resumirItem(item, produto);
    return resumo ? [resumo] : [];
  });
  const { itens: valorizados, total } = valorizarPedido(resumos, PRECOS);
  return copiarPedido({ itens, valorizados, total, observacoes });
}

describe('a cópia de um pedido', () => {
  it('guarda nomes, rótulos, REFs, quantidades por célula, preço unitário, subtotais, total e observações', () => {
    const copia = copiaDe([coleira, cinto], 'entregar na terça');
    expect(copia.versao).toBe(VERSAO_DA_COPIA);
    expect(copia.observacoes).toBe('entregar na terça');
    expect(copia.unidades).toBe(23);
    // Nº 02 (10 × R$ 7,80) e Nº 03 (5 × R$ 8,20) têm preço; o Nº 04 fica "sob consulta" e fora da soma.
    expect(copia.total).toEqual({ centavos: 65300, semPreco: true });
    const [daColeira, doCinto] = copia.itens;
    expect([daColeira.produtoId, daColeira.nome, daColeira.ref, daColeira.semEixos, daColeira.unidades]).toEqual(['coleira-teste', 'Coleira Teste', null, false, 17]);
    expect(daColeira.subtotal).toEqual({ centavos: 11900, semPreco: true });
    expect(daColeira.linhas.map((l) => [l.linha.rotulo, l.linha.ref, l.linha.celulas.map((c) => `${c.rotulo} ${c.quantidade}`), l.linha.quantidade, l.unitario, l.valor])).toEqual([
      ['Nº 02', '1593', ['Preto 10'], 10, 780, 7800],
      ['Nº 03', '1594', ['Azul 5'], 5, 820, 4100],
      ['Nº 04', '1595', ['Azul 2'], 2, null, null],
    ]);
    expect([doCinto.produtoId, doCinto.ref, doCinto.semEixos, doCinto.quantidades, doCinto.subtotal]).toEqual(['cinto-teste', '1727', true, { _: 6 }, { centavos: 53400, semPreco: false }]);
  });

  it('as quantidades por célula são só as que valem no catálogo (é com elas que "Repetir" monta o pedido)', () => {
    const [daColeira] = copiaDe([coleira]).itens;
    expect(daColeira.quantidades).toEqual({ 'n-02|preto': 10, 'n-03|azul': 5, 'n-04|azul': 2 });
  });

  it('um pedido sem nenhum preço não tem total em reais', () => {
    const copia = copiaDe([{ ...coleira, quantidades: { 'n-04|azul': 2 } }]);
    expect(copia.total).toEqual({ centavos: null, semPreco: true });
  });

  it('vira texto e volta igual (é assim que o banco a guarda), e nunca diz a categoria do cliente', () => {
    const copia = copiaDe([coleira, cinto]);
    const texto = JSON.stringify(copia);
    expect(JSON.parse(texto)).toEqual(copia);
    expect(texto).not.toMatch(/lojista|atacado|categoria/i);
  });

  it('itensDaCopia devolve os itens como o pedido em montagem os guarda', () => {
    expect(itensDaCopia(copiaDe([coleira, cinto]))).toEqual([
      { produtoId: 'coleira-teste', nome: 'Coleira Teste', quantidades: { 'n-02|preto': 10, 'n-03|azul': 5, 'n-04|azul': 2 } },
      { produtoId: 'cinto-teste', nome: 'Cinto Teste', quantidades: { _: 6 } },
    ]);
  });
});
````

Crie `src/lib/api/pedidos-no-banco.test.ts`:

````ts
import { describe, expect, it } from 'vitest';
import { CLIENTE_VALIDO, outroCliente } from '../clientes/teste-clientes';
import { VERSAO_DA_COPIA, type CopiaDoPedido } from '../pedido/copia';
import { prepararBanco } from './banco';
import { inserirCliente } from './clientes-no-banco';
import { gravarPedido, listarPedidos, obterPedido, pedidosDosClientes, PEDIDOS_POR_PAGINA } from './pedidos-no-banco';
import { criarD1Falso } from './teste-d1';

const AGORA = Date.UTC(2026, 10, 3, 15, 0, 0);

/** Um banco com dois clientes ativos (ids 1 e 2). */
async function banco() {
  const db = criarD1Falso();
  await prepararBanco(db);
  for (const dados of [CLIENTE_VALIDO, outroCliente()]) {
    await inserirCliente(db, { dados, situacao: 'ativo', categoria: 'lojista', emailConfirmado: true, agora: AGORA });
  }
  return db;
}

/** Uma cópia mínima: o banco só lê dela as unidades e o total, e guarda o resto como texto. */
const copia = (unidades: number, centavos: number | null = unidades * 100, observacoes = ''): CopiaDoPedido => ({
  versao: VERSAO_DA_COPIA,
  itens: [],
  unidades,
  total: { centavos, semPreco: centavos === null },
  observacoes,
});

describe('pedidos no banco', () => {
  it('grava a cópia e dá o número da loja inteira: 1, 2, 3, de qualquer cliente', async () => {
    const db = await banco();
    expect(await gravarPedido(db, { clienteId: 1, identificador: 'aaaaaaaaaaaaaaaa', enviadoEm: AGORA, copia: copia(10) })).toBe(1);
    expect(await gravarPedido(db, { clienteId: 2, identificador: 'bbbbbbbbbbbbbbbb', enviadoEm: AGORA, copia: copia(5) })).toBe(2);
    expect(await gravarPedido(db, { clienteId: 1, identificador: 'cccccccccccccccc', enviadoEm: AGORA, copia: copia(7) })).toBe(3);
  });

  it('o mesmo identificador do mesmo cliente grava por cima, com o mesmo número, e o pedido seguinte não pula número', async () => {
    const db = await banco();
    expect(await gravarPedido(db, { clienteId: 1, identificador: 'aaaaaaaaaaaaaaaa', enviadoEm: AGORA, copia: copia(10, 1000, 'primeira') })).toBe(1);
    expect(await gravarPedido(db, { clienteId: 1, identificador: 'aaaaaaaaaaaaaaaa', enviadoEm: AGORA + 60_000, copia: copia(10, 1200, 'segunda') })).toBe(1);
    expect(await gravarPedido(db, { clienteId: 1, identificador: 'bbbbbbbbbbbbbbbb', enviadoEm: AGORA, copia: copia(3) })).toBe(2);
    const pedido = await obterPedido(db, 1, 1);
    expect(pedido?.copia.observacoes).toBe('segunda');
    expect(pedido?.enviadoEm).toBe(new Date(AGORA + 60_000).toISOString());
    expect(db.ler('SELECT numero FROM pedidos')).toHaveLength(2);
  });

  it('o mesmo identificador de outro cliente é outro pedido', async () => {
    const db = await banco();
    const a = await gravarPedido(db, { clienteId: 1, identificador: 'aaaaaaaaaaaaaaaa', enviadoEm: AGORA, copia: copia(1) });
    const b = await gravarPedido(db, { clienteId: 2, identificador: 'aaaaaaaaaaaaaaaa', enviadoEm: AGORA, copia: copia(2) });
    expect([a, b]).toEqual([1, 2]);
  });

  it('o mesmo pedido enviado duas vezes ao mesmo tempo (com a latência do banco de verdade) fica num pedido só', async () => {
    const db = criarD1Falso({ latencia: true });
    await prepararBanco(db);
    await inserirCliente(db, { dados: CLIENTE_VALIDO, situacao: 'ativo', categoria: 'lojista', emailConfirmado: true, agora: AGORA });
    const envio = (conexao = db.outraConexao()) => gravarPedido(conexao, { clienteId: 1, identificador: 'aaaaaaaaaaaaaaaa', enviadoEm: AGORA, copia: copia(4) });
    const numeros = await Promise.all([envio(), envio(), envio()]);
    expect(numeros).toEqual([1, 1, 1]);
    expect(db.ler('SELECT numero FROM pedidos')).toHaveLength(1);
  });

  it('lista só os pedidos do cliente, do mais novo para o mais antigo, 20 por página', async () => {
    const db = await banco();
    for (let i = 1; i <= 45; i++) await gravarPedido(db, { clienteId: i % 5 === 0 ? 2 : 1, identificador: `pedido-${String(i).padStart(10, '0')}`, enviadoEm: AGORA + i * 1000, copia: copia(i) });
    // 9 dos 45 são do cliente 2 (os múltiplos de 5): sobram 36 do cliente 1.
    const primeira = await listarPedidos(db, 1, 1);
    expect([primeira.pagina, primeira.paginas, primeira.total, primeira.pedidos.length]).toEqual([1, 2, 36, PEDIDOS_POR_PAGINA]);
    expect(primeira.pedidos[0]).toEqual({ numero: 44, enviadoEm: new Date(AGORA + 44_000).toISOString(), unidades: 44, total: { centavos: 4400, semPreco: false } });
    const segunda = await listarPedidos(db, 1, 2);
    expect([segunda.pagina, segunda.pedidos.length, segunda.pedidos.at(-1)?.numero]).toEqual([2, 16, 1]);
    expect([...primeira.pedidos, ...segunda.pedidos].map((p) => p.numero)).toEqual([...Array(45).keys()].map((i) => 45 - i).filter((n) => n % 5 !== 0));
  });

  it('uma página que não existe devolve a mais próxima, e quem não tem pedido recebe a lista vazia', async () => {
    const db = await banco();
    for (let i = 1; i <= 21; i++) await gravarPedido(db, { clienteId: 1, identificador: `pedido-${String(i).padStart(10, '0')}`, enviadoEm: AGORA, copia: copia(1) });
    expect((await listarPedidos(db, 1, 99)).pagina).toBe(2);
    expect((await listarPedidos(db, 1, 0)).pagina).toBe(1);
    expect(await listarPedidos(db, 2, 1)).toEqual({ pedidos: [], pagina: 1, paginas: 1, total: 0 });
  });

  it('o resumo de um pedido sem preço nenhum traz total nulo e "sob consulta"', async () => {
    const db = await banco();
    await gravarPedido(db, { clienteId: 1, identificador: 'aaaaaaaaaaaaaaaa', enviadoEm: AGORA, copia: copia(3, null) });
    expect((await listarPedidos(db, 1, 1)).pedidos[0].total).toEqual({ centavos: null, semPreco: true });
  });

  it('o detalhe devolve a cópia ao dono e nada a outro cliente nem a um número que não existe', async () => {
    const db = await banco();
    await gravarPedido(db, { clienteId: 1, identificador: 'aaaaaaaaaaaaaaaa', enviadoEm: AGORA, copia: copia(10, 1000, 'obs') });
    expect(await obterPedido(db, 1, 1)).toEqual({ numero: 1, enviadoEm: new Date(AGORA).toISOString(), copia: copia(10, 1000, 'obs') });
    expect(await obterPedido(db, 2, 1)).toBeNull();
    expect(await obterPedido(db, 1, 2)).toBeNull();
  });

  it('para o painel: quantos pedidos cada cliente tem e o último (maior número); quem nunca pediu fica de fora', async () => {
    const db = await banco();
    expect(await pedidosDosClientes(db)).toEqual({});
    await gravarPedido(db, { clienteId: 1, identificador: 'aaaaaaaaaaaaaaaa', enviadoEm: AGORA, copia: copia(1) });
    await gravarPedido(db, { clienteId: 1, identificador: 'bbbbbbbbbbbbbbbb', enviadoEm: AGORA + 1000, copia: copia(1) });
    expect(await pedidosDosClientes(db)).toEqual({ '1': { quantidade: 2, ultimo: { numero: 2, enviadoEm: new Date(AGORA + 1000).toISOString() } } });
    await gravarPedido(db, { clienteId: 2, identificador: 'cccccccccccccccc', enviadoEm: AGORA + 2000, copia: copia(1) });
    expect(Object.keys(await pedidosDosClientes(db))).toEqual(['1', '2']);
  });
});
````

Em `src/lib/api/banco.test.ts` (as duas listas de versões passam a ter a 3, e entra o teste da tabela nova), aplique com `git apply`:

````diff
diff --git a/src/lib/api/banco.test.ts b/src/lib/api/banco.test.ts
index b0456a5..ef29c76 100644
--- a/src/lib/api/banco.test.ts
+++ b/src/lib/api/banco.test.ts
@@ -25,13 +25,13 @@ describe('prepararBanco', () => {
     expect(db.consultas()).toBe(depois);
     await prepararBanco(db.outraConexao());
     expect(db.consultas()).toBe(depois + 2);
-    expect(versoes(db)).toEqual([1, 2]);
+    expect(versoes(db)).toEqual([1, 2, 3]);
   });
 
   it('duas requisições ao mesmo tempo num banco vazio: as duas seguem, e a versão é aplicada uma vez só', async () => {
     const db = criarD1Falso();
     await Promise.all([prepararBanco(db), prepararBanco(db.outraConexao())]);
-    expect(versoes(db)).toEqual([1, 2]);
+    expect(versoes(db)).toEqual([1, 2, 3]);
   });
 
   it('a tabela de clientes recusa situação desconhecida, categoria desconhecida, cliente aprovado sem categoria e e-mail repetido', async () => {
@@ -68,4 +68,21 @@ describe('prepararBanco', () => {
     await expect(codigo('entrar')).rejects.toThrow('UNIQUE');
     await expect(codigo('outra')).rejects.toThrow('CHECK');
   });
+
+  it('a versão 3 cria os pedidos: o número nunca volta, e o identificador é um só por cliente', async () => {
+    const db = criarD1Falso();
+    await prepararBanco(db);
+    await db.prepare(inserir('ativo', 'lojista')).run();
+    await db.prepare(inserir('ativo', 'atacado', 'c@d.com')).run();
+    const pedido = (cliente: number, identificador: string) =>
+      db
+        .prepare('INSERT INTO pedidos (cliente_id, identificador, enviado_em, unidades, total_centavos, sem_preco, copia) VALUES (?, ?, 0, 1, NULL, 1, ?)')
+        .bind(cliente, identificador, '{}')
+        .run();
+    expect((await pedido(1, 'aaaa')).meta.last_row_id).toBe(1);
+    await expect(pedido(1, 'aaaa')).rejects.toThrow('UNIQUE');
+    expect((await pedido(2, 'aaaa')).meta.last_row_id).toBe(2);
+    await db.prepare('DELETE FROM pedidos').run();
+    expect((await pedido(1, 'bbbb')).meta.last_row_id).toBe(3);
+  });
 });
````

Em `src/lib/api/clientes-no-banco.test.ts`, aplique:

````diff
diff --git a/src/lib/api/clientes-no-banco.test.ts b/src/lib/api/clientes-no-banco.test.ts
index c64420e..e55a7e2 100644
--- a/src/lib/api/clientes-no-banco.test.ts
+++ b/src/lib/api/clientes-no-banco.test.ts
@@ -2,6 +2,7 @@ import { describe, expect, it } from 'vitest';
 import { CLIENTE_VALIDO, outroCliente } from '../clientes/teste-clientes';
 import { prepararBanco } from './banco';
 import { alterarCliente, apagarCliente, inserirCliente, listarClientes, mudarSituacao, obterCliente, type NovoCliente } from './clientes-no-banco';
+import { gravarPedido } from './pedidos-no-banco';
 import { ErroApi } from './respostas';
 import { criarD1Falso } from './teste-d1';
 
@@ -112,4 +113,20 @@ describe('clientes no banco', () => {
     expect(await apagarCliente(db, 2, 'pendente')).toBe(true);
     expect(await listarClientes(db)).toEqual([]);
   });
+
+  it('apagar leva junto os pedidos do cliente (spec da fase 8, §7.9), e só os dele, mesmo sem o ON DELETE CASCADE', async () => {
+    const db = await banco();
+    // A exclusão é explícita: não depende de o banco fazer a cascata (o SQLite do Node faz; a fidelidade do D1 de verdade, não foi conferida).
+    await db.prepare('PRAGMA foreign_keys = OFF').run();
+    await inserirCliente(db, ativo());
+    await inserirCliente(db, ativo({ dados: outroCliente() }));
+    const copia = { versao: 1 as const, itens: [], unidades: 1, total: { centavos: 100, semPreco: false }, observacoes: '' };
+    await gravarPedido(db, { clienteId: 1, identificador: 'aaaaaaaaaaaaaaaa', enviadoEm: AGORA, copia });
+    await gravarPedido(db, { clienteId: 2, identificador: 'bbbbbbbbbbbbbbbb', enviadoEm: AGORA, copia });
+    // Recusar só apaga um pedido de cadastro pendente: um cliente ativo, e os pedidos dele, ficam.
+    expect(await apagarCliente(db, 1, 'pendente')).toBe(false);
+    expect(db.ler('SELECT cliente_id FROM pedidos ORDER BY cliente_id')).toEqual([{ cliente_id: 1 }, { cliente_id: 2 }]);
+    expect(await apagarCliente(db, 1)).toBe(true);
+    expect(db.ler('SELECT cliente_id FROM pedidos')).toEqual([{ cliente_id: 2 }]);
+  });
 });
````

- [ ] **Passo 2: rode e veja falhar**

```bash
npx vitest run src/lib/pedido/copia.test.ts src/lib/api/pedidos-no-banco.test.ts src/lib/api/banco.test.ts src/lib/api/clientes-no-banco.test.ts
```

Esperado: `Test Files  4 failed (4)` e `Tests  3 failed | 5 passed (8)`. Os dois módulos novos não existem (`Cannot find module './copia'` e `'./pedidos-no-banco'`, e o teste de `clientes-no-banco` também falha, porque importa o segundo), e `banco.test.ts` falha porque o esquema ainda tem duas versões.

- [ ] **Passo 3: implemente**

Em `src/lib/api/banco.ts`, a versão 3 entra no fim da lista:

````diff
diff --git a/src/lib/api/banco.ts b/src/lib/api/banco.ts
index 0e365d1..42e5c41 100644
--- a/src/lib/api/banco.ts
+++ b/src/lib/api/banco.ts
@@ -55,6 +55,23 @@ export const MIGRACOES: readonly (readonly string[])[] = [
     )`,
     'CREATE INDEX tentativas_por_chave ON tentativas (chave, instante)',
   ],
+  // Versão 3 (fase 8c): a cópia de cada pedido que o cliente mandou, para o histórico dele (spec da fase 8, §8). O número é da loja
+  // inteira e nunca volta (AUTOINCREMENT); o identificador, gerado no navegador, é um só por cliente: reenviar o mesmo pedido não
+  // duplica. `unidades` e o total ficam em colunas para a lista não ler a cópia inteira.
+  [
+    `CREATE TABLE pedidos (
+      numero INTEGER PRIMARY KEY AUTOINCREMENT,
+      cliente_id INTEGER NOT NULL REFERENCES clientes (id) ON DELETE CASCADE,
+      identificador TEXT NOT NULL,
+      enviado_em INTEGER NOT NULL,
+      unidades INTEGER NOT NULL,
+      total_centavos INTEGER,
+      sem_preco INTEGER NOT NULL,
+      copia TEXT NOT NULL,
+      UNIQUE (cliente_id, identificador)
+    )`,
+    'CREATE INDEX pedidos_por_cliente ON pedidos (cliente_id, numero)',
+  ],
 ];
 
 /** Os bancos já conferidos nesta instância da Function: a conferência custa duas consultas, e só a primeira requisição paga. */
````

Em `src/lib/api/tipos.ts`, os contratos do histórico:

````diff
diff --git a/src/lib/api/tipos.ts b/src/lib/api/tipos.ts
index 750e4f0..3d2b745 100644
--- a/src/lib/api/tipos.ts
+++ b/src/lib/api/tipos.ts
@@ -1,6 +1,8 @@
 /** Contratos da API do painel (spec §10), compartilhados entre as Pages Functions e o painel. */
 
 import type { DadosDoCliente } from '../clientes/dados';
+import type { CopiaDoPedido } from '../pedido/copia';
+import type { Total } from '../pedido/valores';
 import type { CategoriaDePreco } from '../precos/categorias';
 import type { ResultadoDoEnvio } from './email';
 
@@ -137,3 +139,26 @@ export type PedidoSalvarDados = { dados: DadosDoCliente; alteradoEm: string };
  * preços da categoria de quem pede. Sem o nome nem o id da categoria: o cliente não sabe que existem duas.
  */
 export type PrecosDoCliente = Record<string, Record<string, number>>;
+
+/**
+ * `POST /api/cliente/pedidos` (fase 8c): o pedido que a pessoa acabou de mandar pelo WhatsApp, para o histórico dela. O servidor
+ * confere os itens contra o catálogo e calcula os valores com os preços da categoria do cliente: do navegador vem só o que a
+ * pessoa montou.
+ */
+export type PedidoParaGravar = {
+  /** Gerado no navegador (letras, números e hífen): o mesmo identificador nunca grava duas vezes. */
+  identificador: string;
+  /** Quando a pessoa tocou em enviar, em milissegundos desde 1970. */
+  enviadoEm: number;
+  itens: { produtoId: string; quantidades: Record<string, number> }[];
+  observacoes: string;
+};
+export type PedidoGravado = { numero: number };
+/** Uma linha de "Seus pedidos". `enviadoEm` é ISO 8601. */
+export type ResumoDoPedido = { numero: number; enviadoEm: string; unidades: number; total: Total };
+/** `GET /api/cliente/historico`: 20 pedidos por página, do mais novo para o mais antigo. */
+export type PaginaDePedidos = { pedidos: ResumoDoPedido[]; pagina: number; paginas: number; total: number };
+/** `GET /api/cliente/pedido`: a cópia do pedido como foi enviada. */
+export type PedidoDoHistorico = { numero: number; enviadoEm: string; copia: CopiaDoPedido };
+/** Na lista de clientes do painel: quantos pedidos o cliente tem e o último. Quem nunca pediu fica de fora. */
+export type PedidosDoCliente = { quantidade: number; ultimo: { numero: number; enviadoEm: string } };
````

Crie `src/lib/pedido/copia.ts`:

````ts
import type { Quantidades } from '../grade/quantidades';
import type { ItemPedido } from './pedido';
import type { ItemValorizado, LinhaValorizada, Total } from './valores';

/**
 * A cópia de um pedido enviado (spec da fase 8, §8): o que o histórico guarda e mostra, tudo como estava no dia do envio. É
 * calculada no servidor e nunca traz a categoria do cliente. A versão deixa o formato mudar um dia sem quebrar o que já está
 * guardado.
 */
export const VERSAO_DA_COPIA = 1;

export type CopiaDoItem = {
  produtoId: string;
  nome: string;
  ref: string | null;
  semEixos: boolean;
  /** As quantidades por chave de célula, como o pedido em montagem as guarda: é com elas que "Repetir" monta o pedido. */
  quantidades: Quantidades;
  /** Cada linha com o preço unitário e o valor do dia (`null` é "sob consulta"). */
  linhas: LinhaValorizada[];
  unidades: number;
  subtotal: Total;
};

export type CopiaDoPedido = { versao: typeof VERSAO_DA_COPIA; itens: CopiaDoItem[]; unidades: number; total: Total; observacoes: string };

/**
 * Monta a cópia: `itens` são os do pedido como a pessoa os montou (de onde vêm as quantidades por célula) e `valorizados` e `total`
 * saem de `valorizarPedido`, que já conferiu os itens contra o catálogo. Só as células que valem no catálogo entram.
 */
export function copiarPedido(entrada: { itens: readonly ItemPedido[]; valorizados: readonly ItemValorizado[]; total: Total; observacoes: string }): CopiaDoPedido {
  const itens = entrada.valorizados.map(({ resumo, linhas, total }): CopiaDoItem => {
    const { produto } = resumo;
    const montado = entrada.itens.find((item) => item.produtoId === produto.id);
    const quantidades = Object.fromEntries(produto.celulas.flatMap((chave) => ((montado?.quantidades[chave] ?? 0) > 0 ? [[chave, montado!.quantidades[chave]]] : [])));
    return { produtoId: produto.id, nome: produto.nome, ref: produto.ref, semEixos: resumo.semEixos, quantidades, linhas, unidades: resumo.total, subtotal: total };
  });
  return { versao: VERSAO_DA_COPIA, itens, unidades: itens.reduce((soma, item) => soma + item.unidades, 0), total: entrada.total, observacoes: entrada.observacoes };
}

/** Os itens da cópia como o pedido em montagem os guarda, para "Repetir". */
export function itensDaCopia(copia: CopiaDoPedido): ItemPedido[] {
  return copia.itens.map((item) => ({ produtoId: item.produtoId, nome: item.nome, quantidades: item.quantidades }));
}
````

Crie `src/lib/api/pedidos-no-banco.ts`:

````ts
import type { CopiaDoPedido } from '../pedido/copia';
import type { BancoD1 } from './ambiente';
import type { PaginaDePedidos, PedidoDoHistorico, PedidosDoCliente } from './tipos';

/** "Seus pedidos" mostra 20 por página (spec da fase 8, §8). */
export const PEDIDOS_POR_PAGINA = 20;

export type NovoPedido = { clienteId: number; identificador: string; enviadoEm: number; copia: CopiaDoPedido };

const iso = (ms: number) => new Date(ms).toISOString();

/**
 * Grava a cópia do pedido e devolve o número dele. O mesmo identificador do mesmo cliente grava por cima, com o mesmo número
 * (spec §8: reenviar não duplica). O reenvio é um `UPDATE` antes do `INSERT`, e não um `INSERT ... ON CONFLICT DO UPDATE`: no
 * SQLite o AUTOINCREMENT gasta um número a cada reenvio do segundo caso, e o histórico pularia números.
 */
export async function gravarPedido(db: BancoD1, pedido: NovoPedido): Promise<number> {
  const { copia } = pedido;
  const valores = [pedido.enviadoEm, copia.unidades, copia.total.centavos, copia.total.semPreco ? 1 : 0, JSON.stringify(copia)] as const;
  const atualizar = async () =>
    (
      await db
        .prepare('UPDATE pedidos SET enviado_em = ?, unidades = ?, total_centavos = ?, sem_preco = ?, copia = ? WHERE cliente_id = ? AND identificador = ? RETURNING numero')
        .bind(...valores, pedido.clienteId, pedido.identificador)
        .first<{ numero: number }>()
    )?.numero;
  const existente = await atualizar();
  if (existente !== undefined) return existente;
  try {
    const gravado = await db
      .prepare('INSERT INTO pedidos (cliente_id, identificador, enviado_em, unidades, total_centavos, sem_preco, copia) VALUES (?, ?, ?, ?, ?, ?, ?) RETURNING numero')
      .bind(pedido.clienteId, pedido.identificador, ...valores)
      .first<{ numero: number }>();
    return gravado!.numero;
  } catch (e) {
    // Dois envios do mesmo pedido ao mesmo tempo: o outro gravou entre o UPDATE e o INSERT. Este grava por cima.
    if (e instanceof Error && /UNIQUE constraint failed: pedidos\./.test(e.message)) {
      const numero = await atualizar();
      if (numero !== undefined) return numero;
    }
    throw e;
  }
}

type LinhaDaLista = { numero: number; enviado_em: number; unidades: number; total_centavos: number | null; sem_preco: number };

/** Os pedidos do cliente, do mais novo para o mais antigo. Uma página fora do limite vira a mais próxima. */
export async function listarPedidos(db: BancoD1, clienteId: number, pagina: number): Promise<PaginaDePedidos> {
  const total = (await db.prepare('SELECT count(*) AS total FROM pedidos WHERE cliente_id = ?').bind(clienteId).first<{ total: number }>())?.total ?? 0;
  const paginas = Math.max(1, Math.ceil(total / PEDIDOS_POR_PAGINA));
  const atual = Math.min(Math.max(1, Math.trunc(pagina) || 1), paginas);
  const linhas = await db
    .prepare('SELECT numero, enviado_em, unidades, total_centavos, sem_preco FROM pedidos WHERE cliente_id = ? ORDER BY numero DESC LIMIT ? OFFSET ?')
    .bind(clienteId, PEDIDOS_POR_PAGINA, (atual - 1) * PEDIDOS_POR_PAGINA)
    .all<LinhaDaLista>();
  return {
    pedidos: linhas.results.map((l) => ({ numero: l.numero, enviadoEm: iso(l.enviado_em), unidades: l.unidades, total: { centavos: l.total_centavos, semPreco: l.sem_preco !== 0 } })),
    pagina: atual,
    paginas,
    total,
  };
}

/** A cópia de um pedido do cliente. Um número de outro cliente é igual a um que não existe: `null`. */
export async function obterPedido(db: BancoD1, clienteId: number, numero: number): Promise<PedidoDoHistorico | null> {
  const linha = await db.prepare('SELECT numero, enviado_em, copia FROM pedidos WHERE numero = ? AND cliente_id = ?').bind(numero, clienteId).first<{ numero: number; enviado_em: number; copia: string }>();
  return linha ? { numero: linha.numero, enviadoEm: iso(linha.enviado_em), copia: JSON.parse(linha.copia) as CopiaDoPedido } : null;
}

/** Para a lista de clientes do painel: quantos pedidos cada cliente tem e o último (o de maior número). Quem nunca pediu fica de fora. */
export async function pedidosDosClientes(db: BancoD1): Promise<Record<string, PedidosDoCliente>> {
  const linhas = await db
    .prepare(
      `SELECT p.cliente_id, c.quantidade, p.numero, p.enviado_em
       FROM pedidos p JOIN (SELECT cliente_id, count(*) AS quantidade, max(numero) AS ultimo FROM pedidos GROUP BY cliente_id) c ON c.ultimo = p.numero
       ORDER BY p.cliente_id`,
    )
    .all<{ cliente_id: number; quantidade: number; numero: number; enviado_em: number }>();
  return Object.fromEntries(linhas.results.map((l) => [String(l.cliente_id), { quantidade: l.quantidade, ultimo: { numero: l.numero, enviadoEm: iso(l.enviado_em) } }]));
}
````

Em `src/lib/api/clientes-no-banco.ts`, excluir o cliente apaga os pedidos dele (a exclusão dos pedidos é a primeira do lote, e o resultado que conta é o da última, a do cliente):

````diff
diff --git a/src/lib/api/clientes-no-banco.ts b/src/lib/api/clientes-no-banco.ts
index e17491d..cd8e958 100644
--- a/src/lib/api/clientes-no-banco.ts
+++ b/src/lib/api/clientes-no-banco.ts
@@ -159,19 +159,20 @@ export async function mudarSituacao(
 }
 
 /**
- * Apaga o cliente na hora, com as sessões e os códigos dele, numa transação (spec da fase 8, §7.9); com `situacao`, só se ele
- * ainda estiver nela (recusar só apaga um pedido que continua pendente). `false` quando nada foi apagado.
+ * Apaga o cliente na hora, com as sessões, os códigos e os pedidos dele, numa transação (spec da fase 8, §7.9 e §8); com `situacao`,
+ * só se ele ainda estiver nela (recusar só apaga um pedido que continua pendente). `false` quando nada foi apagado.
  */
 export async function apagarCliente(db: BancoD1, id: number, situacao: SituacaoDoCliente | null = null): Promise<boolean> {
   const desteCliente = 'SELECT {coluna} FROM clientes WHERE id = ?1 AND (?2 IS NULL OR situacao = ?2)';
   const resultados = await db.batch([
+    db.prepare(`DELETE FROM pedidos WHERE cliente_id IN (${desteCliente.replace('{coluna}', 'id')})`).bind(id, situacao),
     db.prepare(`DELETE FROM sessoes WHERE cliente_id IN (${desteCliente.replace('{coluna}', 'id')})`).bind(id, situacao),
     db.prepare(`DELETE FROM codigos WHERE email IN (${desteCliente.replace('{coluna}', 'email')})`).bind(id, situacao),
     // A contagem de códigos pedidos para o e-mail também sai: a Política diz que, ao excluir a conta, tudo é apagado.
     db.prepare(`DELETE FROM tentativas WHERE chave IN (SELECT 'codigo-email:' || email FROM clientes WHERE id = ?1 AND (?2 IS NULL OR situacao = ?2))`).bind(id, situacao),
     db.prepare('DELETE FROM clientes WHERE id = ?1 AND (?2 IS NULL OR situacao = ?2)').bind(id, situacao),
   ]);
-  return resultados[3].meta.changes > 0;
+  return resultados.at(-1)!.meta.changes > 0;
 }
 
 export { COLUNAS as COLUNAS_DO_CLIENTE, deLinha as clienteDaLinha, type Linha as LinhaDoCliente };
````

- [ ] **Passo 4: rode e veja passar**

```bash
npx tsc --noEmit
npx vitest run src/lib/pedido/copia.test.ts src/lib/api/pedidos-no-banco.test.ts src/lib/api/banco.test.ts src/lib/api/clientes-no-banco.test.ts
npx vitest run
```

Esperado: `tsc` sem saída; `Test Files  4 passed (4)` e `Tests  31 passed (31)`; na suíte inteira, `Test Files  202 passed (202)` e `Tests  1912 passed (1912)`.

- [ ] **Passo 5: commit**

```bash
git add -A
git commit -m "feat: a tabela de pedidos (versão 3 do esquema) e a cópia do pedido"
```

---

### Task 2: `POST /api/cliente/pedidos`, com os valores calculados no servidor

A rota que grava a cópia do pedido que o cliente acabou de mandar pelo WhatsApp:
- **Entrada:** `{ identificador, enviadoEm, itens: [{ produtoId, quantidades }], observacoes }`. Do navegador vem só o que a pessoa montou: qualquer preço ou categoria no corpo é ignorado.
- **Ordem das checagens:** Origin e JSON (`receberDoSite`, corpo de até 48 KB); cookie com a forma de um token (401 antes de tocar o banco); sessão do cliente ativo; formato do corpo (400); limite de 30 envios por hora por cliente (429; cada reenvio conta); catálogo; gravação. Responde `{ numero }`.
- **O catálogo** vem de `Dependencias.catalogo`, que no deploy lê o `/catalogo.json` do próprio site pelo `ASSETS` das Pages Functions: o site e as Functions saem juntos, então os produtos que a Function enxerga são os que o cliente viu. Produto fora do catálogo e célula que não existe ficam de fora; sobrando nada, 400. O mesmo produto duas vezes vale a primeira.
- **Os valores** saem de `resumirItem` + `valorizarPedido` (as contas da 8b3) com os preços da categoria da sessão, e a cópia de `copiarPedido` (Task 1). "Sob consulta" vira `null`.
- **A data:** `enviadoEm` vale se for das últimas 24 horas (um reenvio mantém a data certa); fora disso, ou sem sentido, vale a do servidor. As observações são aparadas e limitadas a 500 caracteres.
- **Medido no protótipo:** o handler inteiro leva cerca de 0,5 ms de CPU com o D1 de mentira e um catálogo de 83 produtos (o limite do plano grátis é 10 ms).

**Arquivos:**
- Criar: `functions/api/cliente/pedidos.ts`, `src/lib/api/catalogo-do-deploy.ts`, `src/lib/api/pedidos-do-cliente.ts`
- Modificar: `src/lib/api/ambiente.ts`, `src/lib/api/roteador.ts`, `src/lib/api/teste-api.ts`, `scripts/painel/servidor.ts`
- Testes: criar `src/lib/api/catalogo-do-deploy.test.ts`, `src/lib/api/pedidos-do-cliente.test.ts`; modificar `src/lib/api/roteador.test.ts`, `src/lib/api/independencia.test.ts`

**Interfaces:**
- Consome: `gravarPedido` e `copiarPedido` (Task 1); `bancoDoCliente`, `receberDoSite`, `exigirSessaoDoCliente`, `semSessaoDoCliente`, `tokenDoCookie`, `precosDaCategoria`, `registrarTentativas`, `contarTentativas`, `ErroApi`; `resumirItem`, `valorizarPedido`; `QUANTIDADE_MAXIMA` e `LIMITE_OBSERVACOES`; `criarAmbienteDoCliente`.
- Produz:
  - `ArquivosDoDeploy` e `Ambiente.ASSETS` (`ambiente.ts`);
  - `Dependencias.catalogo: () => Promise<readonly ProdutoIndice[]>` (o do deploy, o do `teste-api.ts` com o catálogo de exemplo e o do servidor local, que lê o `catalogo.json` do `out/`);
  - `catalogoDoDeploy(env)` (`catalogo-do-deploy.ts`);
  - `manipularGravarPedido` e `ENVIOS_POR_HORA` (`pedidos-do-cliente.ts`) e `ROTAS['cliente/pedidos']`.

- [ ] **Passo 1: escreva os testes**

Crie `src/lib/api/catalogo-do-deploy.test.ts`:

````ts
import { describe, expect, it } from 'vitest';
import { conteudoExemplo } from '../conteudo/exemplo';
import { gerarCatalogo } from '../conteudo/indice';
import type { Ambiente } from './ambiente';
import { catalogoDoDeploy } from './catalogo-do-deploy';

const catalogo = gerarCatalogo(conteudoExemplo(), '2026-11-03T12:00:00.000Z');

/** O `ASSETS` das Pages Functions: entrega os arquivos do próprio deploy. Guarda o que foi pedido. */
function assets(resposta: () => Response) {
  const pedidos: string[] = [];
  const env: Ambiente = {
    ASSETS: {
      fetch: async (entrada) => {
        pedidos.push(typeof entrada === 'string' ? entrada : entrada.url);
        return resposta();
      },
    },
  };
  return { env, pedidos };
}

describe('o catálogo do deploy', () => {
  it('lê o /catalogo.json que o build publicou, pelos arquivos do próprio deploy', async () => {
    const { env, pedidos } = assets(() => Response.json(catalogo));
    expect(await catalogoDoDeploy(env)()).toEqual(catalogo.produtos);
    expect(pedidos).toHaveLength(1);
    expect(new URL(pedidos[0]).pathname).toBe('/catalogo.json');
  });

  it('sem o ASSETS, com resposta que não é 200 ou com um formato desconhecido, não inventa um catálogo: falha', async () => {
    await expect(catalogoDoDeploy({})()).rejects.toThrow('ASSETS');
    await expect(catalogoDoDeploy(assets(() => new Response('', { status: 404 })).env)()).rejects.toThrow('404');
    await expect(catalogoDoDeploy(assets(() => Response.json({ versao: 2, produtos: [] })).env)()).rejects.toThrow('formato');
    await expect(catalogoDoDeploy(assets(() => Response.json({ versao: 1, produtos: 'x' })).env)()).rejects.toThrow('formato');
    await expect(catalogoDoDeploy(assets(() => new Response('<html>')).env)()).rejects.toThrow();
  });
});
````

Crie `src/lib/api/pedidos-do-cliente.test.ts`:

````ts
import { describe, expect, it } from 'vitest';
import { outroCliente } from '../clientes/teste-clientes';
import { mudarSituacao } from './clientes-no-banco';
import { obterPedido } from './pedidos-no-banco';
import { ENVIOS_POR_HORA } from './pedidos-do-cliente';
import { INSTANTE_INICIAL } from './teste-api';
import { criarAmbienteDoCliente } from './teste-cliente';

const EMAIL = 'compras@boavista.com.br';
const IDENTIFICADOR = 'a1b2c3d4-e5f6-7890-abcd-ef1234567890';

// O Nº 04 não tem preço de Lojista nem de Atacado; o Nº 99 e o produto "sumiu" não existem no catálogo.
const COLEIRA = { produtoId: 'coleira-teste', quantidades: { 'n-02|preto': 10, 'n-03|azul': 5, 'n-04|azul': 2 } };
const CINTO = { produtoId: 'cinto-teste', quantidades: { _: 6 } };
const pedidoDe = (mudanca: Record<string, unknown> = {}) => ({ identificador: IDENTIFICADOR, enviadoEm: INSTANTE_INICIAL, itens: [COLEIRA, CINTO], observacoes: 'entregar na terça', ...mudanca });

async function ambienteComCliente(categoria: 'lojista' | 'atacado' = 'lojista') {
  const amb = await criarAmbienteDoCliente();
  const cliente = await amb.cadastrar('ativo', outroCliente({ email: EMAIL }), categoria);
  await amb.entrarComo(EMAIL);
  return { amb, cliente };
}

describe('POST /api/cliente/pedidos', () => {
  it('sem cookie, ou com um cookie que não é de sessão, é 401 e nem toca o banco (nem com o banco desligado)', async () => {
    const semBanco = await criarAmbienteDoCliente({ DB: undefined });
    const sem = await semBanco.chamar('pedidos', pedidoDe());
    expect([sem.status, sem.corpo.erro]).toEqual([401, 'nao-autenticado']);
    const comBanco = await criarAmbienteDoCliente();
    const doPainel = await comBanco.chamar('pedidos', pedidoDe(), { cookie: await comBanco.cookieAberto() });
    expect(doPainel.status).toBe(401);
    expect(comBanco.banco.consultas()).toBe(0);
  });

  it('só aceita o próprio site, em JSON, e um cliente de verdade', async () => {
    const { amb } = await ambienteComCliente();
    expect((await amb.chamar('pedidos', pedidoDe(), { origem: 'https://outro.site' })).corpo.erro).toBe('origem-invalida');
    expect((await amb.chamar('pedidos', pedidoDe(), { tipo: 'text/plain' })).corpo.erro).toBe('tipo-invalido');
    expect((await amb.chamar('pedidos', JSON.stringify([1]))).corpo.erro).toBe('pedido-invalido');
    expect((await amb.chamar('pedidos', 'x'.repeat(60 * 1024))).corpo.erro).toBe('muito-grande');
    expect(amb.banco.ler('SELECT * FROM pedidos')).toEqual([]);
  });

  it('o Lojista grava: o servidor confere os itens, calcula os valores com os preços dele e responde só o número', async () => {
    const { amb, cliente } = await ambienteComCliente();
    const r = await amb.chamar('pedidos', pedidoDe());
    expect([r.status, r.corpo]).toEqual([200, { numero: 1 }]);
    expect(r.cabecalhos.get('cache-control')).toBe('no-store');
    const gravado = await obterPedido(amb.banco, cliente.id, 1);
    expect(gravado?.enviadoEm).toBe(new Date(INSTANTE_INICIAL).toISOString());
    const copia = gravado!.copia;
    // Nº 02: 10 × R$ 7,80; Nº 03: 5 × R$ 8,20; Nº 04 sem preço; cinto: 6 × R$ 89,00.
    expect(copia.total).toEqual({ centavos: 7800 + 4100 + 53400, semPreco: true });
    expect([copia.unidades, copia.observacoes]).toEqual([23, 'entregar na terça']);
    expect(copia.itens.map((i) => [i.produtoId, i.nome, i.ref, i.unidades])).toEqual([
      ['coleira-teste', 'Coleira Teste', null, 17],
      ['cinto-teste', 'Cinto Teste', '1727', 6],
    ]);
    expect(copia.itens[0].linhas.map((l) => [l.linha.rotulo, l.unitario, l.valor])).toEqual([
      ['Nº 02', 780, 7800],
      ['Nº 03', 820, 4100],
      ['Nº 04', null, null],
    ]);
    expect(JSON.stringify(copia)).not.toMatch(/lojista|atacado|categoria/i);
    expect(JSON.stringify(r.corpo)).not.toMatch(/lojista|atacado|categoria/i);
  });

  it('o Atacado grava com os preços de Atacado, e o navegador não escolhe preço nem categoria', async () => {
    const { amb, cliente } = await ambienteComCliente('atacado');
    const r = await amb.chamar('pedidos', pedidoDe({ categoria: 'lojista', precos: { 'cinto-teste': { _: 1 } }, itens: [{ ...COLEIRA, preco: 1 }, { ...CINTO, unitario: 1 }] }));
    expect(r.status).toBe(200);
    const { copia } = (await obterPedido(amb.banco, cliente.id, 1))!;
    // O Nº 03 só tem preço de Lojista: para o Atacado é "sob consulta".
    expect(copia.itens[0].linhas.map((l) => l.unitario)).toEqual([690, null, null]);
    expect(copia.itens[1].linhas.map((l) => l.unitario)).toEqual([7900]);
    expect(copia.total).toEqual({ centavos: 6900 + 47400, semPreco: true });
  });

  it('reenviar o mesmo pedido não duplica: grava por cima, com o mesmo número, e o próximo pedido ganha o seguinte', async () => {
    const { amb, cliente } = await ambienteComCliente();
    expect((await amb.chamar('pedidos', pedidoDe())).corpo).toEqual({ numero: 1 });
    expect((await amb.chamar('pedidos', pedidoDe({ observacoes: 'mudou a observação' }))).corpo).toEqual({ numero: 1 });
    expect((await obterPedido(amb.banco, cliente.id, 1))!.copia.observacoes).toBe('mudou a observação');
    expect((await amb.chamar('pedidos', pedidoDe({ identificador: 'outro-pedido-0000000000' }))).corpo).toEqual({ numero: 2 });
    expect(amb.banco.ler('SELECT numero FROM pedidos ORDER BY numero')).toEqual([{ numero: 1 }, { numero: 2 }]);
  });

  it('produto que saiu do catálogo e célula que não existe ficam de fora; sobrando nada, é 400; o mesmo produto duas vezes vale a primeira', async () => {
    const { amb, cliente } = await ambienteComCliente();
    const itens = [{ produtoId: 'sumiu', quantidades: { _: 3 } }, { ...COLEIRA, quantidades: { 'n-02|preto': 4, 'n-99|preto': 9 } }, { ...COLEIRA, quantidades: { 'n-03|azul': 8 } }];
    expect((await amb.chamar('pedidos', pedidoDe({ itens }))).status).toBe(200);
    const { copia } = (await obterPedido(amb.banco, cliente.id, 1))!;
    expect(copia.itens.map((i) => [i.produtoId, i.quantidades])).toEqual([['coleira-teste', { 'n-02|preto': 4 }]]);
    const nada = await amb.chamar('pedidos', pedidoDe({ identificador: 'outro-pedido-0000000000', itens: [{ produtoId: 'sumiu', quantidades: { _: 3 } }, { ...COLEIRA, quantidades: { 'n-99|preto': 1 } }] }));
    expect([nada.status, nada.corpo.erro]).toEqual([400, 'pedido-invalido']);
    expect(amb.banco.ler('SELECT numero FROM pedidos')).toHaveLength(1);
  });

  it.each([
    ['identificador curto', { identificador: 'abc' }],
    ['identificador com caracteres estranhos', { identificador: 'a b c d e f g h i j k l m n o p' }],
    ['sem identificador', { identificador: undefined }],
    ['sem itens', { itens: [] }],
    ['itens que não é uma lista', { itens: { coleira: 1 } }],
    ['mais de 100 itens', { itens: Array.from({ length: 101 }, (_, i) => ({ produtoId: `p-${i}`, quantidades: { _: 1 } })) }],
    ['item sem produto', { itens: [{ quantidades: { _: 1 } }] }],
    ['quantidades que não é um objeto', { itens: [{ produtoId: 'cinto-teste', quantidades: [1] }] }],
    ['quantidade zero', { itens: [{ produtoId: 'cinto-teste', quantidades: { _: 0 } }] }],
    ['quantidade quebrada', { itens: [{ produtoId: 'cinto-teste', quantidades: { _: 1.5 } }] }],
    ['quantidade acima de 9999', { itens: [{ produtoId: 'cinto-teste', quantidades: { _: 10000 } }] }],
    ['quantidade em texto', { itens: [{ produtoId: 'cinto-teste', quantidades: { _: '3' } }] }],
    ['observações que não são texto', { observacoes: 7 }],
  ])('recusa com 400: %s', async (_nome, mudanca) => {
    const { amb } = await ambienteComCliente();
    const r = await amb.chamar('pedidos', pedidoDe(mudanca));
    expect([r.status, r.corpo.erro]).toEqual([400, 'pedido-invalido']);
    expect(amb.banco.ler('SELECT * FROM pedidos')).toEqual([]);
  });

  it('as observações vão aparadas e limitadas a 500 caracteres; sem elas, ficam vazias', async () => {
    const { amb, cliente } = await ambienteComCliente();
    await amb.chamar('pedidos', pedidoDe({ observacoes: `  ${'x'.repeat(600)}  ` }));
    await amb.chamar('pedidos', pedidoDe({ identificador: 'outro-pedido-0000000000', observacoes: undefined }));
    expect((await obterPedido(amb.banco, cliente.id, 1))!.copia.observacoes).toBe('x'.repeat(500));
    expect((await obterPedido(amb.banco, cliente.id, 2))!.copia.observacoes).toBe('');
  });

  it('a data do envio é a que o navegador mandou, se for das últimas 24 horas; fora disso (ou sem sentido), vale a do servidor', async () => {
    const { amb, cliente } = await ambienteComCliente();
    const HORA = 3_600_000;
    const casos: [unknown, number][] = [
      [INSTANTE_INICIAL - 3 * HORA, INSTANTE_INICIAL - 3 * HORA],
      [INSTANTE_INICIAL - 30 * HORA, INSTANTE_INICIAL],
      [INSTANTE_INICIAL + HORA, INSTANTE_INICIAL],
      ['ontem', INSTANTE_INICIAL],
      [1.5, INSTANTE_INICIAL],
      [undefined, INSTANTE_INICIAL],
    ];
    for (const [i, [enviado]] of casos.entries()) await amb.chamar('pedidos', pedidoDe({ identificador: `pedido-numero-${String(i).padStart(10, '0')}`, enviadoEm: enviado }));
    const datas = await Promise.all(casos.map(async (_, i) => (await obterPedido(amb.banco, cliente.id, i + 1))!.enviadoEm));
    expect(datas).toEqual(casos.map(([, esperado]) => new Date(esperado).toISOString()));
  });

  it(`no máximo ${ENVIOS_POR_HORA} envios por hora por cliente: o seguinte é 429, e depois de uma hora volta a valer`, async () => {
    const { amb } = await ambienteComCliente();
    const enviar = (i: number) => amb.chamar('pedidos', pedidoDe({ identificador: `pedido-numero-${String(i).padStart(10, '0')}` }));
    for (let i = 0; i < ENVIOS_POR_HORA; i++) expect((await enviar(i)).status).toBe(200);
    const demais = await enviar(99);
    expect([demais.status, demais.corpo.erro]).toEqual([429, 'limite-de-tentativas']);
    amb.avancar(61 * 60 * 1000);
    expect((await enviar(99)).status).toBe(200);
  });

  it('cliente bloqueado ou excluído no meio do caminho: 401, e nada é gravado', async () => {
    const { amb, cliente } = await ambienteComCliente();
    await mudarSituacao(amb.banco, cliente.id, 'ativo', 'bloqueado', null, amb.deps.agora());
    const r = await amb.chamar('pedidos', pedidoDe());
    expect([r.status, r.corpo.erro]).toEqual([401, 'nao-autenticado']);
    expect(amb.banco.ler('SELECT * FROM pedidos')).toEqual([]);
  });

  it('sem o banco ligado, diz o que falta; com o catálogo fora do ar, é um erro do servidor e nada é gravado', async () => {
    const { amb } = await ambienteComCliente();
    amb.deps.catalogo = async () => {
      throw new Error('sem catálogo');
    };
    const r = await amb.chamar('pedidos', pedidoDe());
    expect([r.status, r.corpo.erro]).toEqual([500, 'interno']);
    expect(amb.banco.ler('SELECT * FROM pedidos')).toEqual([]);
    const semBanco = await criarAmbienteDoCliente({ DB: undefined });
    semBanco.trocarCookie(`pc_cliente=${'a'.repeat(43)}`);
    const falta = await semBanco.chamar('pedidos', pedidoDe());
    expect([falta.status, falta.corpo.erro, falta.corpo.mensagem]).toEqual([500, 'configuracao', 'Falta configurar na Cloudflare: DB.']);
  });
});
````

Em `src/lib/api/roteador.test.ts` (a rota nova entra na lista) e em `src/lib/api/independencia.test.ts` (agora são 22 Functions), aplique:

````diff
diff --git a/src/lib/api/roteador.test.ts b/src/lib/api/roteador.test.ts
index 4f28e03..a6201e2 100644
--- a/src/lib/api/roteador.test.ts
+++ b/src/lib/api/roteador.test.ts
@@ -30,6 +30,7 @@ describe('roteador da API', () => {
       'cliente/conta': 'GET',
       'cliente/dados': 'POST',
       'cliente/precos': 'GET',
+      'cliente/pedidos': 'POST',
       'cliente/excluir': 'POST',
     });
   });
````

````diff
diff --git a/src/lib/api/independencia.test.ts b/src/lib/api/independencia.test.ts
index 57a19e2..dacee76 100644
--- a/src/lib/api/independencia.test.ts
+++ b/src/lib/api/independencia.test.ts
@@ -34,8 +34,8 @@ const funcoes = (fs.readdirSync(path.join(raiz, 'functions', 'api'), { recursive
   .map((f) => path.join(raiz, 'functions', 'api', f));
 
 describe('a API roda nos Workers, sem Node', () => {
-  it('há 21 Pages Functions para conferir (7 do painel, 6 da tela Clientes e 8 do cliente no site)', () => {
-    expect(funcoes).toHaveLength(21);
+  it('há 22 Pages Functions para conferir (7 do painel, 6 da tela Clientes e 9 do cliente no site)', () => {
+    expect(funcoes).toHaveLength(22);
   });
 
   it.each(funcoes.map((f) => [path.basename(f), f]))('%s: nada do que ela carrega usa Node nem pacotes de fora', (_nome, entrada) => {
````

- [ ] **Passo 2: rode e veja falhar**

```bash
npx vitest run src/lib/api/catalogo-do-deploy.test.ts src/lib/api/pedidos-do-cliente.test.ts src/lib/api/roteador.test.ts src/lib/api/independencia.test.ts
```

Esperado: `Test Files  4 failed (4)` e `Tests  2 failed | 49 passed (51)`.

- [ ] **Passo 3: implemente**

Crie `src/lib/api/catalogo-do-deploy.ts`:

````ts
import type { ProdutoIndice } from '../conteudo/indice';
import type { Ambiente } from './ambiente';

/** O host não importa: o `ASSETS` das Pages Functions só olha o caminho. */
const ENDERECO_DO_CATALOGO = 'https://assets.invalid/catalogo.json';

/**
 * O catálogo que o build publicou (`/catalogo.json`), lido dos arquivos do próprio deploy pelo `ASSETS` das Pages Functions (spec da
 * fase 8, §8): o site e as Functions saem juntos, então os produtos que a Function enxerga são os que o cliente viu. Os produtos são
 * os ativos, com os eixos e as células que valem no pedido. Falha, em vez de inventar um catálogo, quando não consegue ler.
 */
export function catalogoDoDeploy(env: Ambiente): () => Promise<readonly ProdutoIndice[]> {
  return async () => {
    if (!env.ASSETS) throw new Error('O ASSETS não está ligado: não dá para ler o catálogo do deploy.');
    const resposta = await env.ASSETS.fetch(ENDERECO_DO_CATALOGO);
    if (!resposta.ok) throw new Error(`O catalogo.json do deploy respondeu ${resposta.status}.`);
    const catalogo = (await resposta.json()) as { versao?: unknown; produtos?: unknown };
    if (catalogo.versao !== 1 || !Array.isArray(catalogo.produtos)) throw new Error('O catalogo.json do deploy está em um formato desconhecido.');
    return catalogo.produtos as ProdutoIndice[];
  };
}
````

Em `src/lib/api/ambiente.ts`, o `ASSETS` e o `catalogo`:

````diff
diff --git a/src/lib/api/ambiente.ts b/src/lib/api/ambiente.ts
index 5baf651..4dd7044 100644
--- a/src/lib/api/ambiente.ts
+++ b/src/lib/api/ambiente.ts
@@ -1,6 +1,8 @@
 import config from '../../../content/config.json';
 import precosDoDeploy from '../../../content/precos.json';
+import type { ProdutoIndice } from '../conteudo/indice';
 import type { CategoriaDePreco } from '../precos/categorias';
+import { catalogoDoDeploy } from './catalogo-do-deploy';
 
 /** Armazém chave-valor no formato do Workers KV (só o que a API usa). */
 export interface ArmazemChaveValor {
@@ -30,8 +32,15 @@ export interface BancoD1 {
   batch(comandos: ComandoD1[]): Promise<ResultadoD1[]>;
 }
 
+/** Os arquivos estáticos do próprio deploy (`env.ASSETS` das Pages Functions): só o `fetch`. */
+export interface ArquivosDoDeploy {
+  fetch(entrada: string | Request): Promise<Response>;
+}
+
 /** Segredos e ligações configurados na Cloudflare (spec §13). Nada disso entra no repositório. */
 export type Ambiente = {
+  /** Os arquivos do deploy, entregues pelo Pages a toda Function sem configurar nada (fase 8c: o `/catalogo.json`). */
+  ASSETS?: ArquivosDoDeploy;
   ADMIN_SENHA_HASH?: string;
   SESSAO_SEGREDO?: string;
   GITHUB_TOKEN?: string;
@@ -64,6 +73,8 @@ export type Dependencias = {
   loja: LojaDaApi;
   /** Os preços das duas categorias (fase 8b3). Só `GET /api/cliente/precos` os lê, e só devolve os da categoria de quem pede. */
   precos: TabelaDePrecos;
+  /** Os produtos ativos do catálogo (fase 8c): o pedido que o cliente manda é conferido contra eles. Falha se não consegue ler. */
+  catalogo: () => Promise<readonly ProdutoIndice[]>;
   fetch: FetchApi;
   /** Milissegundos desde 1970. */
   agora: () => number;
@@ -86,6 +97,8 @@ export function dependenciasPadrao(env: Ambiente, waitUntil?: (tarefa: Promise<u
     loja: { nome: config.loja.nome, email: config.loja.email, whatsapp: config.loja.whatsapp },
     // O mesmo vale para os preços: o deploy empacota o `content/precos.json`, e um preço publicado no painel chega aqui no deploy seguinte.
     precos: precosDoDeploy.precos,
+    // O catálogo é o `/catalogo.json` que o build publicou junto com estas Functions.
+    catalogo: catalogoDoDeploy(env),
     // Uma seta, e não `fetch` solto: nos Workers, chamar `deps.fetch(...)` com `this` trocado dá "Illegal invocation".
     fetch: (entrada, init) => fetch(entrada, init),
     agora: () => Date.now(),
````

Crie `src/lib/api/pedidos-do-cliente.ts`:

````ts
import { QUANTIDADE_MAXIMA } from '../grade/quantidades';
import { copiarPedido } from '../pedido/copia';
import { LIMITE_OBSERVACOES } from '../pedido/lojista';
import type { ItemPedido } from '../pedido/pedido';
import { resumirItem } from '../pedido/resumo';
import { valorizarPedido } from '../pedido/valores';
import { contarTentativas, registrarTentativas } from './acesso-no-banco';
import type { Dependencias } from './ambiente';
import { bancoDoCliente, receberDoSite } from './cliente';
import { gravarPedido } from './pedidos-no-banco';
import { precosDaCategoria } from './precos-do-cliente';
import { comTratamento, ErroApi, respostaJson } from './respostas';
import { exigirSessaoDoCliente, semSessaoDoCliente, tokenDoCookie } from './sessao-do-cliente';
import type { PedidoGravado } from './tipos';

/** Um cliente aprovado manda poucos pedidos por hora; o limite só barra quem enche o banco (cada reenvio conta). */
export const ENVIOS_POR_HORA = 30;
const HORA_MS = 60 * 60 * 1000;
/** Um pedido de 100 produtos com 400 células cada cabe em menos que isto; o `keepalive` do navegador aceita até 64 KB. */
const LIMITE_DO_CORPO = 48 * 1024;
const MAXIMO_DE_ITENS = 100;
const MAXIMO_DE_CELULAS = 400;

const invalido = () => new ErroApi(400, 'pedido-invalido', 'Pedido inválido.');
const ehObjeto = (valor: unknown): valor is Record<string, unknown> => typeof valor === 'object' && valor !== null && !Array.isArray(valor);

/** Os itens como o pedido em montagem os guarda: o mesmo produto duas vezes vale a primeira, como em `lerPedidoSalvo`. */
function lerItens(valor: unknown): ItemPedido[] {
  if (!Array.isArray(valor) || valor.length === 0 || valor.length > MAXIMO_DE_ITENS) throw invalido();
  const itens: ItemPedido[] = [];
  for (const bruto of valor) {
    if (!ehObjeto(bruto) || typeof bruto.produtoId !== 'string' || !bruto.produtoId || bruto.produtoId.length > 100 || !ehObjeto(bruto.quantidades)) throw invalido();
    const celulas = Object.entries(bruto.quantidades);
    if (celulas.length === 0 || celulas.length > MAXIMO_DE_CELULAS) throw invalido();
    for (const [chave, n] of celulas) {
      if (chave.length > 100 || typeof n !== 'number' || !Number.isInteger(n) || n < 1 || n > QUANTIDADE_MAXIMA) throw invalido();
    }
    if (!itens.some((item) => item.produtoId === bruto.produtoId)) itens.push({ produtoId: bruto.produtoId, nome: bruto.produtoId, quantidades: bruto.quantidades as Record<string, number> });
  }
  return itens;
}

/**
 * `POST /api/cliente/pedidos`: `{ identificador, enviadoEm, itens, observacoes }` → `{ numero }` (spec da fase 8, §8). Guarda a cópia do
 * pedido que o cliente acabou de mandar pelo WhatsApp. Os itens são conferidos contra o catálogo do deploy e os valores saem dos
 * preços da categoria da sessão: nada de preço nem de categoria vem do navegador. O mesmo identificador não duplica: grava por
 * cima, com o mesmo número. `enviadoEm` vale se for das últimas 24 horas (um reenvio mantém a data certa); senão, vale a do servidor.
 */
export function manipularGravarPedido(request: Request, deps: Dependencias): Promise<Response> {
  return comTratamento(async () => {
    const corpo = await receberDoSite(request, LIMITE_DO_CORPO);
    if (!tokenDoCookie(request.headers.get('cookie'))) throw semSessaoDoCliente();
    const db = await bancoDoCliente(deps);
    const { cliente } = await exigirSessaoDoCliente(request, deps, db);
    if (!cliente.categoria) throw semSessaoDoCliente();
    const agora = deps.agora();

    const { identificador, observacoes: texto, enviadoEm: informado } = corpo;
    if (typeof identificador !== 'string' || !/^[A-Za-z0-9-]{16,64}$/.test(identificador)) throw invalido();
    if (texto !== undefined && typeof texto !== 'string') throw invalido();
    const itens = lerItens(corpo.itens);
    const observacoes = (texto ?? '').trim().slice(0, LIMITE_OBSERVACOES);
    const enviadoEm = typeof informado === 'number' && Number.isInteger(informado) && informado <= agora && informado > agora - 24 * HORA_MS ? informado : agora;

    const chave = `pedido-cliente:${cliente.id}`;
    await registrarTentativas(db, [chave], agora);
    if ((await contarTentativas(db, chave, agora - HORA_MS)) > ENVIOS_POR_HORA) {
      throw new ErroApi(429, 'limite-de-tentativas', 'Muitos pedidos enviados em pouco tempo. Espere uma hora e envie de novo.');
    }

    const produtos = new Map((await deps.catalogo()).map((produto) => [produto.id, produto]));
    const resumos = itens.flatMap((item) => {
      const produto = produtos.get(item.produtoId);
      const resumo = produto && resumirItem(item, produto);
      return resumo ? [resumo] : [];
    });
    if (resumos.length === 0) throw new ErroApi(400, 'pedido-invalido', 'Nenhum produto do pedido está no catálogo.');
    const valorizado = valorizarPedido(resumos, precosDaCategoria(deps.precos, cliente.categoria));
    const copia = copiarPedido({ itens, valorizados: valorizado.itens, total: valorizado.total, observacoes });
    const numero = await gravarPedido(db, { clienteId: cliente.id, identificador, enviadoEm, copia });
    return respostaJson({ numero } satisfies PedidoGravado);
  });
}
````

Em `src/lib/api/roteador.ts`, registre a rota:

````diff
diff --git a/src/lib/api/roteador.ts b/src/lib/api/roteador.ts
index fa9d8b6..9ff0225 100644
--- a/src/lib/api/roteador.ts
+++ b/src/lib/api/roteador.ts
@@ -21,6 +21,7 @@ import {
 import { manipularEstado } from './estado';
 import { manipularHistorico } from './historico';
 import { manipularLogin, manipularLogout } from './login';
+import { manipularGravarPedido } from './pedidos-do-cliente';
 import { manipularPublicar } from './publicar';
 import { respostaDeErro, ErroApi } from './respostas';
 import { manipularRestaurar } from './restaurar';
@@ -54,6 +55,7 @@ export const ROTAS = {
   'cliente/conta': { metodo: 'GET', tratar: manipularConta },
   'cliente/dados': { metodo: 'POST', tratar: manipularSalvarDados },
   'cliente/precos': { metodo: 'GET', tratar: manipularPrecos },
+  'cliente/pedidos': { metodo: 'POST', tratar: manipularGravarPedido },
   'cliente/excluir': { metodo: 'POST', tratar: manipularExcluirConta },
 } as const satisfies Record<string, Rota>;
 
````

Crie `functions/api/cliente/pedidos.ts`:

````ts
import { dependenciasPadrao, type ContextoPages } from '../../../src/lib/api/ambiente';
import { ROTAS } from '../../../src/lib/api/roteador';

export const onRequestPost = (contexto: ContextoPages) =>
  ROTAS['cliente/pedidos'].tratar(contexto.request, dependenciasPadrao(contexto.env, contexto.waitUntil?.bind(contexto)));
````

O catálogo de teste e o do servidor local (que lê o `catalogo.json` do `out/`, como o deploy lê o do site):

````diff
diff --git a/src/lib/api/teste-api.ts b/src/lib/api/teste-api.ts
index 0720f26..6eea93f 100644
--- a/src/lib/api/teste-api.ts
+++ b/src/lib/api/teste-api.ts
@@ -1,4 +1,5 @@
 import { conteudoExemplo } from '../conteudo/exemplo';
+import { gerarCatalogo } from '../conteudo/indice';
 import type { Ambiente, Dependencias, LojaDaApi, TabelaDePrecos } from './ambiente';
 import { URL_DO_RESEND } from './email';
 import { ITERACOES_MINIMAS, gerarHashSenha } from './senha';
@@ -61,6 +62,8 @@ export async function criarAmbienteDeTeste(
     env,
     loja: LOJA_DE_TESTE,
     precos: PRECOS_DE_TESTE,
+    // O catálogo de exemplo: os mesmos três produtos de `PRECOS_DE_TESTE` (a coleira Nº × cor e os dois cintos).
+    catalogo: async () => gerarCatalogo(conteudoExemplo(), '2026-11-03T12:00:00.000Z').produtos,
     fetch: rede,
     agora: () => agora,
     esperar: async (ms) => {
````

````diff
diff --git a/scripts/painel/servidor.ts b/scripts/painel/servidor.ts
index f433eb3..aa89200 100644
--- a/scripts/painel/servidor.ts
+++ b/scripts/painel/servidor.ts
@@ -1,7 +1,10 @@
 import { randomBytes } from 'node:crypto';
+import fs from 'node:fs';
 import http from 'node:http';
 import type { AddressInfo } from 'node:net';
+import path from 'node:path';
 import { Readable } from 'node:stream';
+import type { ProdutoIndice } from '../../src/lib/conteudo/indice';
 import { lerDadosDoCliente } from '../../src/lib/clientes/dados';
 import type { Ambiente, Dependencias } from '../../src/lib/api/ambiente';
 import { prepararBanco } from '../../src/lib/api/banco';
@@ -72,6 +75,8 @@ export async function iniciarServidorDoPainel(opcoes: OpcoesDoServidor): Promise
     env,
     loja: { nome: config.loja.nome, email: config.loja.email, whatsapp: config.loja.whatsapp },
     precos,
+    // Como no deploy: o catálogo é o `catalogo.json` do `out/` que o servidor serve.
+    catalogo: async () => (JSON.parse(fs.readFileSync(path.join(opcoes.raiz, 'catalogo.json'), 'utf8')) as { produtos: ProdutoIndice[] }).produtos,
     fetch: (url, init) => {
       if (url === URL_DO_RESEND) return resend.fetch(url, init);
       if (url === URL_DO_TURNSTILE) return turnstile.fetch(url, init);
````

- [ ] **Passo 4: rode e veja passar**

```bash
npx tsc --noEmit
npx vitest run src/lib/api/catalogo-do-deploy.test.ts src/lib/api/pedidos-do-cliente.test.ts src/lib/api/roteador.test.ts src/lib/api/independencia.test.ts
npx vitest run
```

Esperado: `tsc` sem saída; `Test Files  4 passed (4)` e `Tests  79 passed (79)`; na suíte inteira, `Test Files  204 passed (204)` e `Tests  1940 passed (1940)`.

- [ ] **Passo 5: confira que o Pages entrega o `catalogo.json` às Functions**

O teste usa um `ASSETS` de mentira; só o runtime do Pages mostra que o de verdade entrega o `/catalogo.json`. Use um `out/` que tenha o `catalogo.json` (o de qualquer `npm run build:teste` ou `npm run build`; se não houver, rode um antes). Crie, só para esta conferência, `functions/api/zz-catalogo.ts` (a rota tem de ficar em `/api/`, o único caminho que o `_routes.json` manda para as Functions):

```ts
import { dependenciasPadrao, type ContextoPages } from '../../src/lib/api/ambiente';

// DESCARTÁVEL: confere que o ASSETS das Pages Functions entrega o /catalogo.json do deploy.
export const onRequestGet = async (contexto: ContextoPages) => {
  const produtos = await dependenciasPadrao(contexto.env).catalogo();
  return Response.json({ produtos: produtos.length, primeiro: produtos[0]?.id });
};
```

Suba o Pages local, peça a rota e a rota nova, e encerre:

```bash
npx --yes wrangler@4.147.0 pages dev out --port 8799 --compatibility-date=2026-10-01
```

Em outro terminal:

```bash
curl -s http://127.0.0.1:8799/api/zz-catalogo
curl -s -X POST -H "content-type: application/json" -H "origin: http://127.0.0.1:8799" -d '{}' http://127.0.0.1:8799/api/cliente/pedidos
```

Esperado: o primeiro devolve `{"produtos":<número de produtos ativos do out/>,"primeiro":"<id>"}` (no protótipo, `{"produtos":12,…}`); o segundo, `{"erro":"nao-autenticado",…}` com status 401. O log do `wrangler` mostra `Compiled Worker successfully`. Se o npm falhar com `ECOMPROMISED`, rode de novo.

Depois, **apague** `functions/api/zz-catalogo.ts` e a pasta `.wrangler`, e encerre o que o `npx` deixou aberto: pelo PowerShell, os processos `node.exe` com "wrangler" na linha de comando e depois `workerd.exe` (o `Ctrl+C` não mata os filhos). Confirme que a porta 8799 ficou livre.

- [ ] **Passo 6: commit**

```bash
git status --short
git add -A
git commit -m "feat: POST /api/cliente/pedidos grava a cópia do pedido, com os valores calculados no servidor"
```

`git status` não pode listar `zz-catalogo.ts` nem `.wrangler`.

---
### Task 3: `GET /api/cliente/historico` e `GET /api/cliente/pedido`

As duas rotas de leitura de "Seus pedidos", e a conferência de que excluir apaga tudo:
- **`GET /api/cliente/historico?pagina=N`:** os pedidos do cliente da sessão, 20 por página, do mais novo para o mais antigo, com número, data, unidades e total. Uma página que não existe, ou que não é número, vira a mais próxima. A resposta é `{ pedidos, pagina, paginas, total }`.
- **`GET /api/cliente/pedido?numero=N`:** a cópia do pedido, como foi gravada. O número de outro cliente é igual a um que não existe: 404 `pedido-inexistente`, com a mesma resposta nos dois casos. Um número que não é inteiro positivo de até 9 dígitos é 400.
- **Sem sessão é 401 antes de tocar o banco**, como a rota dos preços; o cookie do painel e uma sessão bloqueada também dão 401. As respostas vêm com `Cache-Control: private, no-store` e nunca dizem a categoria.
- **Os nomes dos tratadores** são `manipularHistoricoDePedidos` e `manipularPedidoDoHistorico`: `manipularHistorico` já é o do histórico de publicações do painel.
- **Excluir apaga os pedidos** (spec §7.9), pela própria conta e pelo painel; o número do pedido seguinte não volta.

**Arquivos:**
- Criar: `functions/api/cliente/historico.ts`, `functions/api/cliente/pedido.ts`
- Modificar: `src/lib/api/pedidos-do-cliente.ts`, `src/lib/api/roteador.ts`, `src/lib/api/tipos.ts`
- Testes: modificar `src/lib/api/pedidos-do-cliente.test.ts`, `src/lib/api/roteador.test.ts`, `src/lib/api/independencia.test.ts`

**Interfaces:**
- Consome: `listarPedidos` e `obterPedido` (Task 1); `bancoDoCliente`, `exigirSessaoDoCliente`, `semSessaoDoCliente`, `tokenDoCookie`; `criarAmbienteDoCliente`.
- Produz: `manipularHistoricoDePedidos` e `manipularPedidoDoHistorico` (`pedidos-do-cliente.ts`), `ROTAS['cliente/historico']` e `ROTAS['cliente/pedido']`, o código de erro `pedido-inexistente` (`tipos.ts`) e as duas Functions.

- [ ] **Passo 1: escreva os testes**

Em `src/lib/api/pedidos-do-cliente.test.ts` entram os testes das duas rotas e os da exclusão; em `roteador.test.ts` e `independencia.test.ts`, as rotas novas (agora são 24 Functions). Aplique:

````diff
diff --git a/src/lib/api/pedidos-do-cliente.test.ts b/src/lib/api/pedidos-do-cliente.test.ts
index b8e9951..a0ed926 100644
--- a/src/lib/api/pedidos-do-cliente.test.ts
+++ b/src/lib/api/pedidos-do-cliente.test.ts
@@ -3,7 +3,8 @@ import { outroCliente } from '../clientes/teste-clientes';
 import { mudarSituacao } from './clientes-no-banco';
 import { obterPedido } from './pedidos-no-banco';
 import { ENVIOS_POR_HORA } from './pedidos-do-cliente';
-import { INSTANTE_INICIAL } from './teste-api';
+import { tratarApi } from './roteador';
+import { INSTANTE_INICIAL, pedido } from './teste-api';
 import { criarAmbienteDoCliente } from './teste-cliente';
 
 const EMAIL = 'compras@boavista.com.br';
@@ -173,3 +174,118 @@ describe('POST /api/cliente/pedidos', () => {
     expect([falta.status, falta.corpo.erro, falta.corpo.mensagem]).toEqual([500, 'configuracao', 'Falta configurar na Cloudflare: DB.']);
   });
 });
+
+/** Grava `quantos` pedidos do cliente da sessão, cada um com o seu identificador, e devolve os números. */
+async function gravarVarios(amb: Awaited<ReturnType<typeof ambienteComCliente>>['amb'], quantos: number, inicio = 0) {
+  const numeros: number[] = [];
+  for (let i = inicio; i < inicio + quantos; i++) {
+    numeros.push((await amb.chamar('pedidos', pedidoDe({ identificador: `pedido-numero-${String(i).padStart(10, '0')}`, observacoes: `pedido ${i}` }))).corpo.numero);
+  }
+  return numeros;
+}
+
+describe('GET /api/cliente/historico', () => {
+  it('sem cookie, ou com o cookie do painel, é 401 e nem toca o banco', async () => {
+    const amb = await criarAmbienteDoCliente();
+    expect((await amb.chamar('historico')).status).toBe(401);
+    expect((await amb.chamar('historico', undefined, { cookie: await amb.cookieAberto() })).status).toBe(401);
+    expect(amb.banco.consultas()).toBe(0);
+  });
+
+  it('lista os pedidos do cliente do mais novo para o mais antigo, 20 por página, sem cache e sem dizer a categoria', async () => {
+    const { amb } = await ambienteComCliente();
+    await gravarVarios(amb, 25);
+    const primeira = await amb.chamar('historico');
+    expect([primeira.status, primeira.cabecalhos.get('cache-control')]).toEqual([200, 'private, no-store']);
+    expect([primeira.corpo.pagina, primeira.corpo.paginas, primeira.corpo.total, primeira.corpo.pedidos.length]).toEqual([1, 2, 25, 20]);
+    expect(primeira.corpo.pedidos[0]).toEqual({ numero: 25, enviadoEm: new Date(INSTANTE_INICIAL).toISOString(), unidades: 23, total: { centavos: 65300, semPreco: true } });
+    expect(primeira.corpo.pedidos.at(-1).numero).toBe(6);
+    const segunda = await amb.chamar('historico?pagina=2');
+    expect([segunda.corpo.pagina, segunda.corpo.pedidos.map((p: { numero: number }) => p.numero)]).toEqual([2, [5, 4, 3, 2, 1]]);
+    expect(JSON.stringify([primeira.corpo, segunda.corpo])).not.toMatch(/lojista|atacado|categoria/i);
+  });
+
+  it('uma página que não existe ou não é número vira a mais próxima', async () => {
+    const { amb } = await ambienteComCliente();
+    await gravarVarios(amb, 21);
+    for (const [pagina, esperada] of [['99999', 2], ['0', 1], ['-3', 1], ['abc', 1], ['1.7', 1], ['', 1]] as const) {
+      expect([pagina, (await amb.chamar(`historico?pagina=${pagina}`)).corpo.pagina]).toEqual([pagina, esperada]);
+    }
+  });
+
+  it('cada cliente vê só os pedidos dele, e quem ainda não pediu recebe a lista vazia', async () => {
+    const { amb } = await ambienteComCliente();
+    await gravarVarios(amb, 2);
+    await amb.cadastrar('ativo', outroCliente({ email: 'outro@loja.com.br' }), 'atacado');
+    await amb.entrarComo('outro@loja.com.br');
+    expect((await amb.chamar('historico')).corpo).toEqual({ pedidos: [], pagina: 1, paginas: 1, total: 0 });
+    await amb.chamar('pedidos', pedidoDe({ identificador: 'pedido-do-outro-cliente-0' }));
+    expect((await amb.chamar('historico')).corpo.pedidos.map((p: { numero: number }) => p.numero)).toEqual([3]);
+  });
+
+  it('cliente bloqueado: 401', async () => {
+    const { amb, cliente } = await ambienteComCliente();
+    await gravarVarios(amb, 1);
+    await mudarSituacao(amb.banco, cliente.id, 'ativo', 'bloqueado', null, amb.deps.agora());
+    expect((await amb.chamar('historico')).status).toBe(401);
+  });
+});
+
+describe('GET /api/cliente/pedido', () => {
+  it('devolve a cópia do pedido do cliente, como foi gravada, sem cache e sem dizer a categoria', async () => {
+    const { amb } = await ambienteComCliente();
+    await gravarVarios(amb, 1);
+    const r = await amb.chamar('pedido?numero=1');
+    expect([r.status, r.cabecalhos.get('cache-control')]).toEqual([200, 'private, no-store']);
+    expect([r.corpo.numero, r.corpo.enviadoEm, r.corpo.copia.observacoes, r.corpo.copia.unidades]).toEqual([1, new Date(INSTANTE_INICIAL).toISOString(), 'pedido 0', 23]);
+    expect(r.corpo.copia.itens[0].quantidades).toEqual(COLEIRA.quantidades);
+    expect(JSON.stringify(r.corpo)).not.toMatch(/lojista|atacado|categoria/i);
+  });
+
+  it('o número de outro cliente é igual a um número que não existe: 404, sem dizer qual', async () => {
+    const { amb } = await ambienteComCliente();
+    await gravarVarios(amb, 1);
+    await amb.cadastrar('ativo', outroCliente({ email: 'outro@loja.com.br' }), 'atacado');
+    await amb.entrarComo('outro@loja.com.br');
+    const dele = await amb.chamar('pedido?numero=1');
+    const inexistente = await amb.chamar('pedido?numero=99');
+    expect([dele.status, dele.corpo]).toEqual([404, inexistente.corpo]);
+    expect([inexistente.status, inexistente.corpo.erro]).toEqual([404, 'pedido-inexistente']);
+  });
+
+  it.each([[''], ['?numero='], ['?numero=abc'], ['?numero=0'], ['?numero=-1'], ['?numero=1.5'], ['?numero=12345678901'], ['?numero=1&numero=2x']])('o número "%s" não é um número de pedido: 400', async (consulta) => {
+    const { amb } = await ambienteComCliente();
+    const r = await amb.chamar(`pedido${consulta}`);
+    expect([r.status, r.corpo.erro]).toEqual([400, 'pedido-invalido']);
+  });
+
+  it('sem cookie, ou com o cookie do painel, é 401', async () => {
+    const amb = await criarAmbienteDoCliente();
+    expect((await amb.chamar('pedido?numero=1')).status).toBe(401);
+    expect((await amb.chamar('pedido?numero=1', undefined, { cookie: await amb.cookieAberto() })).status).toBe(401);
+    expect(amb.banco.consultas()).toBe(0);
+  });
+});
+
+describe('excluir o cliente apaga os pedidos dele (spec da fase 8, §7.9)', () => {
+  it('pela própria conta: os pedidos somem e o número do próximo não volta', async () => {
+    const { amb } = await ambienteComCliente();
+    await gravarVarios(amb, 2);
+    expect((await amb.chamar('excluir', {})).status).toBe(204);
+    expect(amb.banco.ler('SELECT * FROM pedidos')).toEqual([]);
+    await amb.cadastrar('ativo', outroCliente({ email: 'novo@loja.com.br' }));
+    await amb.entrarComo('novo@loja.com.br');
+    expect((await amb.chamar('pedidos', pedidoDe({ identificador: 'pedido-depois-da-exclusao' }))).corpo).toEqual({ numero: 3 });
+  });
+
+  it('pelo painel: os pedidos dele somem, e os dos outros ficam', async () => {
+    const { amb, cliente } = await ambienteComCliente();
+    await gravarVarios(amb, 2);
+    const outro = await amb.cadastrar('ativo', outroCliente({ email: 'outro@loja.com.br' }), 'atacado');
+    await amb.entrarComo('outro@loja.com.br');
+    await gravarVarios(amb, 1, 10);
+    const r = await tratarApi(pedido('/api/clientes/excluir', { cookie: await amb.cookieAberto(), corpo: { id: cliente.id } }), amb.deps);
+    expect(r.status).toBe(204);
+    expect(amb.banco.ler('SELECT cliente_id FROM pedidos')).toEqual([{ cliente_id: outro.id }]);
+  });
+});
````

````diff
diff --git a/src/lib/api/roteador.test.ts b/src/lib/api/roteador.test.ts
index a6201e2..b5849ec 100644
--- a/src/lib/api/roteador.test.ts
+++ b/src/lib/api/roteador.test.ts
@@ -31,6 +31,8 @@ describe('roteador da API', () => {
       'cliente/dados': 'POST',
       'cliente/precos': 'GET',
       'cliente/pedidos': 'POST',
+      'cliente/historico': 'GET',
+      'cliente/pedido': 'GET',
       'cliente/excluir': 'POST',
     });
   });
````

````diff
diff --git a/src/lib/api/independencia.test.ts b/src/lib/api/independencia.test.ts
index dacee76..4869577 100644
--- a/src/lib/api/independencia.test.ts
+++ b/src/lib/api/independencia.test.ts
@@ -34,8 +34,8 @@ const funcoes = (fs.readdirSync(path.join(raiz, 'functions', 'api'), { recursive
   .map((f) => path.join(raiz, 'functions', 'api', f));
 
 describe('a API roda nos Workers, sem Node', () => {
-  it('há 22 Pages Functions para conferir (7 do painel, 6 da tela Clientes e 9 do cliente no site)', () => {
-    expect(funcoes).toHaveLength(22);
+  it('há 24 Pages Functions para conferir (7 do painel, 6 da tela Clientes e 11 do cliente no site)', () => {
+    expect(funcoes).toHaveLength(24);
   });
 
   it.each(funcoes.map((f) => [path.basename(f), f]))('%s: nada do que ela carrega usa Node nem pacotes de fora', (_nome, entrada) => {
````

- [ ] **Passo 2: rode e veja falhar**

```bash
npx vitest run src/lib/api/pedidos-do-cliente.test.ts src/lib/api/roteador.test.ts src/lib/api/independencia.test.ts
```

Esperado: `Test Files  3 failed (3)` e `Tests  18 failed | 77 passed (95)`.

- [ ] **Passo 3: implemente**

Em `src/lib/api/pedidos-do-cliente.ts`, os dois tratadores (o cliente da chamada sai de uma função só, que o POST da Task 2 passa a usar também):

````diff
diff --git a/src/lib/api/pedidos-do-cliente.ts b/src/lib/api/pedidos-do-cliente.ts
index 86ab546..7bffebd 100644
--- a/src/lib/api/pedidos-do-cliente.ts
+++ b/src/lib/api/pedidos-do-cliente.ts
@@ -7,7 +7,7 @@ import { valorizarPedido } from '../pedido/valores';
 import { contarTentativas, registrarTentativas } from './acesso-no-banco';
 import type { Dependencias } from './ambiente';
 import { bancoDoCliente, receberDoSite } from './cliente';
-import { gravarPedido } from './pedidos-no-banco';
+import { gravarPedido, listarPedidos, obterPedido } from './pedidos-no-banco';
 import { precosDaCategoria } from './precos-do-cliente';
 import { comTratamento, ErroApi, respostaJson } from './respostas';
 import { exigirSessaoDoCliente, semSessaoDoCliente, tokenDoCookie } from './sessao-do-cliente';
@@ -49,9 +49,7 @@ function lerItens(valor: unknown): ItemPedido[] {
 export function manipularGravarPedido(request: Request, deps: Dependencias): Promise<Response> {
   return comTratamento(async () => {
     const corpo = await receberDoSite(request, LIMITE_DO_CORPO);
-    if (!tokenDoCookie(request.headers.get('cookie'))) throw semSessaoDoCliente();
-    const db = await bancoDoCliente(deps);
-    const { cliente } = await exigirSessaoDoCliente(request, deps, db);
+    const { db, cliente } = await clienteDaChamada(request, deps);
     if (!cliente.categoria) throw semSessaoDoCliente();
     const agora = deps.agora();
 
@@ -81,3 +79,35 @@ export function manipularGravarPedido(request: Request, deps: Dependencias): Pro
     return respostaJson({ numero } satisfies PedidoGravado);
   });
 }
+
+/** O cliente da sessão, no banco: 401 sem cookie com a forma de um token (antes de tocar o banco) e para quem não está ativo. */
+async function clienteDaChamada(request: Request, deps: Dependencias) {
+  if (!tokenDoCookie(request.headers.get('cookie'))) throw semSessaoDoCliente();
+  const db = await bancoDoCliente(deps);
+  const { cliente } = await exigirSessaoDoCliente(request, deps, db);
+  return { db, cliente };
+}
+
+/** Os pedidos mudam a cada envio e dependem de quem pede: nenhum cache, do navegador ou da Cloudflare, guarda a resposta. */
+const SEM_CACHE = { 'cache-control': 'private, no-store' };
+
+/** `GET /api/cliente/historico?pagina=N`: "Seus pedidos", 20 por página, do mais novo para o mais antigo (spec da fase 8, §8). */
+export function manipularHistoricoDePedidos(request: Request, deps: Dependencias): Promise<Response> {
+  return comTratamento(async () => {
+    const { db, cliente } = await clienteDaChamada(request, deps);
+    const pagina = Number(new URL(request.url).searchParams.get('pagina'));
+    return respostaJson(await listarPedidos(db, cliente.id, pagina), 200, SEM_CACHE);
+  });
+}
+
+/** `GET /api/cliente/pedido?numero=N`: a cópia de um pedido do cliente. O número de outro cliente é igual a um que não existe: 404. */
+export function manipularPedidoDoHistorico(request: Request, deps: Dependencias): Promise<Response> {
+  return comTratamento(async () => {
+    const numeros = new URL(request.url).searchParams.getAll('numero');
+    const { db, cliente } = await clienteDaChamada(request, deps);
+    if (numeros.length !== 1 || !/^[1-9]\d{0,8}$/.test(numeros[0])) throw invalido();
+    const pedido = await obterPedido(db, cliente.id, Number(numeros[0]));
+    if (!pedido) throw new ErroApi(404, 'pedido-inexistente', 'Este pedido não existe.');
+    return respostaJson(pedido, 200, SEM_CACHE);
+  });
+}
````

Em `src/lib/api/tipos.ts`, o código de erro novo:

````diff
diff --git a/src/lib/api/tipos.ts b/src/lib/api/tipos.ts
index 3d2b745..4657dd3 100644
--- a/src/lib/api/tipos.ts
+++ b/src/lib/api/tipos.ts
@@ -38,6 +38,7 @@ export type CodigoErro =
   | 'email-falhou'
   | 'ja-cadastrado'
   | 'cadastro-em-analise'
+  | 'pedido-inexistente'
   | 'interno';
 
 /** Corpo de toda resposta de erro. `conflitos` só vem no 409 de `/api/publicar`. */
````

Em `src/lib/api/roteador.ts`, registre as rotas:

````diff
diff --git a/src/lib/api/roteador.ts b/src/lib/api/roteador.ts
index 9ff0225..876d988 100644
--- a/src/lib/api/roteador.ts
+++ b/src/lib/api/roteador.ts
@@ -21,7 +21,7 @@ import {
 import { manipularEstado } from './estado';
 import { manipularHistorico } from './historico';
 import { manipularLogin, manipularLogout } from './login';
-import { manipularGravarPedido } from './pedidos-do-cliente';
+import { manipularGravarPedido, manipularHistoricoDePedidos, manipularPedidoDoHistorico } from './pedidos-do-cliente';
 import { manipularPublicar } from './publicar';
 import { respostaDeErro, ErroApi } from './respostas';
 import { manipularRestaurar } from './restaurar';
@@ -56,6 +56,8 @@ export const ROTAS = {
   'cliente/dados': { metodo: 'POST', tratar: manipularSalvarDados },
   'cliente/precos': { metodo: 'GET', tratar: manipularPrecos },
   'cliente/pedidos': { metodo: 'POST', tratar: manipularGravarPedido },
+  'cliente/historico': { metodo: 'GET', tratar: manipularHistoricoDePedidos },
+  'cliente/pedido': { metodo: 'GET', tratar: manipularPedidoDoHistorico },
   'cliente/excluir': { metodo: 'POST', tratar: manipularExcluirConta },
 } as const satisfies Record<string, Rota>;
 
````

Crie `functions/api/cliente/historico.ts`:

````ts
import { dependenciasPadrao, type ContextoPages } from '../../../src/lib/api/ambiente';
import { ROTAS } from '../../../src/lib/api/roteador';

export const onRequestGet = (contexto: ContextoPages) =>
  ROTAS['cliente/historico'].tratar(contexto.request, dependenciasPadrao(contexto.env, contexto.waitUntil?.bind(contexto)));
````

Crie `functions/api/cliente/pedido.ts`:

````ts
import { dependenciasPadrao, type ContextoPages } from '../../../src/lib/api/ambiente';
import { ROTAS } from '../../../src/lib/api/roteador';

export const onRequestGet = (contexto: ContextoPages) =>
  ROTAS['cliente/pedido'].tratar(contexto.request, dependenciasPadrao(contexto.env, contexto.waitUntil?.bind(contexto)));
````

- [ ] **Passo 4: rode e veja passar**

```bash
npx tsc --noEmit
npx vitest run src/lib/api/pedidos-do-cliente.test.ts src/lib/api/roteador.test.ts src/lib/api/independencia.test.ts
npx vitest run
```

Esperado: `tsc` sem saída; `Test Files  3 passed (3)` e `Tests  99 passed (99)`; na suíte inteira, `Test Files  204 passed (204)` e `Tests  1962 passed (1962)`.

- [ ] **Passo 5: commit**

```bash
git add -A
git commit -m "feat: GET /api/cliente/historico e /api/cliente/pedido: Seus pedidos, 20 por página, e a cópia de cada um"
```

---

### Task 4: o painel mostra o último pedido e quantos pedidos cada cliente tem

Não há tela de pedidos no painel (spec §3): só dois acréscimos à tela Clientes.
- **A lista** (`GET /api/clientes/lista`) ganha `pedidos`: por id do cliente, quantos pedidos ele mandou e o último (número e data). Quem nunca pediu fica de fora. É uma consulta só, e `ClienteDoPainel` não muda.
- **Cada linha da lista** diz "Último pedido: nº 42 · 03/11/2026" (a data no horário da loja) ou "Sem pedidos". **A ficha** de um cliente aprovado ganha a linha "Pedidos": "3 pedidos; o último, o nº 42, em 03/11/2026" ou "Nenhum pedido enviado pelo site ainda.".
- **A captura da tela Clientes no guia** (`docs/guia-do-painel/18-clientes.png`) não é refeita aqui: ela continua certa, só sem a linha nova, até a próxima rodada de `npm run guia:capturas`.

**Arquivos:**
- Modificar: `src/lib/api/tipos.ts`, `src/lib/api/clientes.ts`, `src/lib/painel/clientes.ts`, `src/lib/painel/teste-painel.ts`, `src/componentes/painel/TelaDeClientes.tsx`, `src/componentes/painel/FichaDoCliente.tsx`
- Testes: modificar `src/lib/api/clientes.test.ts`, `src/lib/painel/clientes.test.ts`, `src/lib/painel/api-clientes.test.ts`, `src/componentes/painel/TelaDeClientes.test.tsx`, `src/componentes/painel/FichaDoCliente.test.tsx`

**Interfaces:**
- Consome: `pedidosDosClientes` e `PedidosDoCliente` (Task 1); `dataCurta` (`texto/datas.ts`) e `plural`.
- Produz: `ListaDeClientes.pedidos` (`tipos.ts`); `textoDoUltimoPedido(pedidos)` e `textoDosPedidos(pedidos)` (`painel/clientes.ts`); a propriedade `pedidos` da `FichaDoCliente`; `ServidorDeTeste.pedidoDoCliente(clienteId, enviadoEm?)` (`teste-painel.ts`), que grava um pedido direto no banco de mentira para os testes das telas.

- [ ] **Passo 1: escreva os testes**

Aplique, um por vez:

````diff
diff --git a/src/lib/api/clientes.test.ts b/src/lib/api/clientes.test.ts
index 94375a7..e00810a 100644
--- a/src/lib/api/clientes.test.ts
+++ b/src/lib/api/clientes.test.ts
@@ -2,6 +2,7 @@ import { afterEach, describe, expect, it, vi } from 'vitest';
 import { CLIENTE_VALIDO, outroCliente } from '../clientes/teste-clientes';
 import { prepararBanco } from './banco';
 import { inserirCliente } from './clientes-no-banco';
+import { gravarPedido } from './pedidos-no-banco';
 import { tratarApi } from './roteador';
 import { criarAmbienteComGithub, pedido } from './teste-api';
 import type { Ambiente } from './ambiente';
@@ -40,10 +41,21 @@ describe('API da tela Clientes', () => {
   });
 
   it('a lista começa vazia, sem cache, e diz se os e-mails estão ligados', async () => {
-    expect(await (await ambiente()).chamar('lista')).toEqual({ status: 200, cache: 'no-store', corpo: { clientes: [], emailLigado: true } });
+    expect(await (await ambiente()).chamar('lista')).toEqual({ status: 200, cache: 'no-store', corpo: { clientes: [], emailLigado: true, pedidos: {} } });
     expect((await (await ambiente({ RESEND_API_KEY: undefined })).chamar('lista')).corpo.emailLigado).toBe(false);
   });
 
+  it('a lista traz quantos pedidos cada cliente tem e o último, só de quem já pediu (spec da fase 8, §8)', async () => {
+    const { chamar, banco, deps } = await ambiente();
+    const boaVista = (await chamar('salvar', { dados: CLIENTE_VALIDO, categoria: 'lojista' })).corpo.cliente as ClienteDoPainel;
+    await chamar('salvar', { dados: outroCliente({ email: 'sem@pedido.com.br' }), categoria: 'atacado' });
+    const copia = { versao: 1 as const, itens: [], unidades: 1, total: { centavos: 100, semPreco: false }, observacoes: '' };
+    await gravarPedido(banco, { clienteId: boaVista.id, identificador: 'aaaaaaaaaaaaaaaa', enviadoEm: deps.agora(), copia });
+    await gravarPedido(banco, { clienteId: boaVista.id, identificador: 'bbbbbbbbbbbbbbbb', enviadoEm: deps.agora() + 1000, copia });
+    const { pedidos } = (await chamar('lista')).corpo;
+    expect(pedidos).toEqual({ [String(boaVista.id)]: { quantidade: 2, ultimo: { numero: 2, enviadoEm: new Date(deps.agora() + 1000).toISOString() } } });
+  });
+
   it('cadastrar pelo painel cria o cliente ativo e manda as boas-vindas para o e-mail dele', async () => {
     const { chamar, resend } = await ambiente();
     const r = await chamar('salvar', { dados: CLIENTE_VALIDO, categoria: 'atacado' });
````

````diff
diff --git a/src/lib/painel/clientes.test.ts b/src/lib/painel/clientes.test.ts
index 892e86e..60ccec7 100644
--- a/src/lib/painel/clientes.test.ts
+++ b/src/lib/painel/clientes.test.ts
@@ -2,7 +2,7 @@ import { describe, expect, it } from 'vitest';
 import type { ClienteDoPainel } from '../api/tipos';
 import { normalizarDadosDoCliente } from '../clientes/dados';
 import { CLIENTE_VALIDO, outroCliente } from '../clientes/teste-clientes';
-import { AVISOS, clientesDaLista, cnpjRepetidoEm, pedidosPendentes, textoDoEmail } from './clientes';
+import { AVISOS, clientesDaLista, cnpjRepetidoEm, pedidosPendentes, textoDoEmail, textoDoUltimoPedido, textoDosPedidos } from './clientes';
 
 let proximo = 1;
 function cliente(mudanca: Partial<ClienteDoPainel> = {}, dados = CLIENTE_VALIDO): ClienteDoPainel {
@@ -40,6 +40,16 @@ describe('tela Clientes: lista, busca e avisos', () => {
     expect(cnpjRepetidoEm(boaVista, todos)).toEqual([]);
   });
 
+  it('o último pedido e a quantidade de pedidos, em palavras, com a data no horário da loja', () => {
+    const tres = { quantidade: 3, ultimo: { numero: 42, enviadoEm: '2026-11-04T02:30:00.000Z' } };
+    // 02:30 UTC de 04/11 ainda é 03/11 em Capinzal.
+    expect(textoDoUltimoPedido(tres)).toBe('Último pedido: nº 42 · 03/11/2026');
+    expect(textoDoUltimoPedido(undefined)).toBe('Sem pedidos');
+    expect(textoDosPedidos(tres)).toBe('3 pedidos; o último, o nº 42, em 03/11/2026');
+    expect(textoDosPedidos({ quantidade: 1, ultimo: tres.ultimo })).toBe('1 pedido; o último, o nº 42, em 03/11/2026');
+    expect(textoDosPedidos(undefined)).toBe('Nenhum pedido enviado pelo site ainda.');
+  });
+
   it('os avisos das ações dizem o que aconteceu com o e-mail', () => {
     expect(textoDoEmail('falhou', 'x@y.com', 'de aprovação')).toBe('O e-mail não foi enviado; avise o cliente pelo WhatsApp.');
     expect(AVISOS.aprovado(pedido1, 'atacado', 'enviado')).toBe('Pet Shop Exemplo Ltda aprovado como Atacado. O e-mail de aprovação foi enviado para a@a.com.');
````

````diff
diff --git a/src/lib/painel/api-clientes.test.ts b/src/lib/painel/api-clientes.test.ts
index a7403bb..24433d8 100644
--- a/src/lib/painel/api-clientes.test.ts
+++ b/src/lib/painel/api-clientes.test.ts
@@ -8,7 +8,7 @@ describe('API da tela Clientes no painel', () => {
   it('lista, cadastra, aprova, bloqueia e exclui pela API de verdade', async () => {
     const s = await criarServidorDeTeste();
     await s.entrar();
-    expect(await s.clientes.lista()).toEqual({ clientes: [], emailLigado: true });
+    expect(await s.clientes.lista()).toEqual({ clientes: [], emailLigado: true, pedidos: {} });
     const { cliente, email } = await s.clientes.salvar({ dados: CLIENTE_VALIDO, categoria: 'lojista' });
     expect([cliente?.situacao, email]).toEqual(['ativo', 'enviado']);
     const pedido = await s.pedidoDeCadastro(outroCliente());
````

````diff
diff --git a/src/componentes/painel/TelaDeClientes.test.tsx b/src/componentes/painel/TelaDeClientes.test.tsx
index 01a9e3e..7248928 100644
--- a/src/componentes/painel/TelaDeClientes.test.tsx
+++ b/src/componentes/painel/TelaDeClientes.test.tsx
@@ -49,8 +49,21 @@ describe('TelaDeClientes', () => {
     expect(within(cartao).getByText('CNPJ já cadastrado em Agropecuária Boa Vista Ltda.')).toBeInTheDocument();
     const lista = screen.getByRole('region', { name: 'Clientes cadastrados (2)' });
     expect(within(lista).getAllByRole('listitem').map((l) => l.textContent)).toEqual([
-      'Açougue CentralChapecó/SC · Atacado›',
-      'Agropecuária Boa Vista LtdaBoa Vista AgroCapinzal/SC · Lojista›',
+      'Açougue CentralChapecó/SC · AtacadoSem pedidos›',
+      'Agropecuária Boa Vista LtdaBoa Vista AgroCapinzal/SC · LojistaSem pedidos›',
+    ]);
+  });
+
+  it('cada cliente mostra o último pedido (número e data); quem nunca pediu mostra "Sem pedidos"', async () => {
+    const { servidor } = await comClientes();
+    const [boaVista] = (await servidor.clientes.lista()).clientes;
+    await servidor.pedidoDoCliente(boaVista.id, Date.UTC(2026, 10, 3, 15, 0, 0));
+    await servidor.pedidoDoCliente(boaVista.id, Date.UTC(2026, 10, 5, 12, 0, 0));
+    await abrir(servidor);
+    const lista = screen.getByRole('region', { name: 'Clientes cadastrados (2)' });
+    expect(within(lista).getAllByRole('listitem').map((l) => l.textContent)).toEqual([
+      'Açougue CentralChapecó/SC · AtacadoSem pedidos›',
+      'Agropecuária Boa Vista LtdaBoa Vista AgroCapinzal/SC · LojistaÚltimo pedido: nº 2 · 05/11/2026›',
     ]);
   });
 
@@ -87,7 +100,7 @@ describe('TelaDeClientes', () => {
     await abrir(servidor);
     const lista = screen.getByRole('region', { name: 'Clientes cadastrados (2)' });
     fireEvent.change(screen.getByLabelText('Buscar'), { target: { value: 'acougue' } });
-    expect(within(lista).getAllByRole('listitem').map((l) => l.textContent)).toEqual(['Açougue CentralChapecó/SC · Atacado›']);
+    expect(within(lista).getAllByRole('listitem').map((l) => l.textContent)).toEqual(['Açougue CentralChapecó/SC · AtacadoSem pedidos›']);
     fireEvent.change(screen.getByLabelText('Buscar'), { target: { value: '11222333' } });
     expect(within(lista).getAllByRole('listitem')).toHaveLength(1);
     fireEvent.change(screen.getByLabelText('Buscar'), { target: { value: 'ninguém' } });
````

````diff
diff --git a/src/componentes/painel/FichaDoCliente.test.tsx b/src/componentes/painel/FichaDoCliente.test.tsx
index 3f3be33..bef1cc6 100644
--- a/src/componentes/painel/FichaDoCliente.test.tsx
+++ b/src/componentes/painel/FichaDoCliente.test.tsx
@@ -55,6 +55,21 @@ describe('ficha do cliente', () => {
     expect(screen.getByRole('radio', { name: 'Lojista' })).toHaveFocus();
   });
 
+  it('a ficha de um cliente diz quantos pedidos ele tem e o último; sem pedido, diz que não há', async () => {
+    const servidor = await criarServidorDeTeste();
+    await servidor.entrar();
+    const { cliente } = await servidor.clientes.salvar({ dados: CLIENTE_VALIDO, categoria: 'lojista' });
+    await servidor.clientes.salvar({ dados: outroCliente({ email: 'sem@pedido.com.br', razaoSocial: 'Sem Pedido Ltda' }), categoria: 'atacado' });
+    await servidor.pedidoDoCliente(cliente!.id, Date.UTC(2026, 10, 3, 15, 0, 0));
+    await abrir(servidor);
+    fireEvent.click(within(lista()).getByRole('button', { name: /Agropecuária Boa Vista Ltda/ }));
+    expect(screen.getByText('Pedidos')).toBeInTheDocument();
+    expect(screen.getByText('1 pedido; o último, o nº 1, em 03/11/2026')).toBeInTheDocument();
+    fireEvent.click(screen.getByRole('button', { name: '← Voltar para a lista' }));
+    fireEvent.click(await within(await screen.findByRole('region', { name: /Clientes cadastrados/ })).findByRole('button', { name: /Sem Pedido Ltda/ }));
+    expect(screen.getByText('Nenhum pedido enviado pelo site ainda.')).toBeInTheDocument();
+  });
+
   it('cadastra como Atacado, volta para a lista com o aviso do e-mail de boas-vindas', async () => {
     const servidor = await abrir();
     fireEvent.click(screen.getByRole('button', { name: '+ Novo cliente' }));
````

- [ ] **Passo 2: rode e veja falhar**

```bash
npx vitest run src/lib/api/clientes.test.ts src/lib/painel/clientes.test.ts src/lib/painel/api-clientes.test.ts src/componentes/painel/TelaDeClientes.test.tsx src/componentes/painel/FichaDoCliente.test.tsx
```

Esperado: `Test Files  5 failed (5)` e `Tests  8 failed | 37 passed (45)`.

- [ ] **Passo 3: implemente**

O contrato da lista e a rota:

````diff
diff --git a/src/lib/api/tipos.ts b/src/lib/api/tipos.ts
index 4657dd3..6884122 100644
--- a/src/lib/api/tipos.ts
+++ b/src/lib/api/tipos.ts
@@ -109,8 +109,11 @@ export type ClienteDoPainel = {
   alteradoEm: string;
 };
 
-/** `GET /api/clientes/lista`. `emailLigado` é falso enquanto a chave do Resend não foi cadastrada na Cloudflare. */
-export type ListaDeClientes = { clientes: ClienteDoPainel[]; emailLigado: boolean };
+/**
+ * `GET /api/clientes/lista`. `emailLigado` é falso enquanto a chave do Resend não foi cadastrada na Cloudflare. `pedidos` (fase 8c)
+ * tem, por id do cliente, quantos pedidos ele mandou pelo site e o último; quem nunca pediu fica de fora.
+ */
+export type ListaDeClientes = { clientes: ClienteDoPainel[]; emailLigado: boolean; pedidos: Record<string, PedidosDoCliente> };
 
 /**
  * `POST /api/clientes/salvar`: sem `id` cadastra (ativo, com boas-vindas); com `id`, altera os dados e a categoria. A
````

````diff
diff --git a/src/lib/api/clientes.ts b/src/lib/api/clientes.ts
index 751d010..5ad2932 100644
--- a/src/lib/api/clientes.ts
+++ b/src/lib/api/clientes.ts
@@ -6,6 +6,7 @@ import { alterarCliente, apagarCliente, inserirCliente, listarClientes, mudarSit
 import { lerJson } from './corpo';
 import { emailLigado, enviarEmail } from './email';
 import { emailDeAprovacao, emailDeBoasVindas, emailDeRecusa, type ContextoDoEmail } from './emails-de-clientes';
+import { pedidosDosClientes } from './pedidos-no-banco';
 import { exigirAmbiente, exigirJson, exigirOrigem, exigirSessao } from './protecao';
 import { comTratamento, ErroApi, respostaJson, respostaVazia } from './respostas';
 import type { ListaDeClientes, RespostaDeCliente } from './tipos';
@@ -68,7 +69,8 @@ const contexto = (request: Request, deps: Dependencias): ContextoDoEmail => ({ l
 export function manipularListaDeClientes(request: Request, deps: Dependencias): Promise<Response> {
   return comTratamento(async () => {
     await exigirSessao(request, deps);
-    const lista: ListaDeClientes = { clientes: await listarClientes(await banco(deps)), emailLigado: emailLigado(deps.env) };
+    const db = await banco(deps);
+    const lista: ListaDeClientes = { clientes: await listarClientes(db), emailLigado: emailLigado(deps.env), pedidos: await pedidosDosClientes(db) };
     return respostaJson(lista);
   });
 }
````

Os textos e o ajudante dos testes das telas:

````diff
diff --git a/src/lib/painel/clientes.ts b/src/lib/painel/clientes.ts
index 645569b..ded8970 100644
--- a/src/lib/painel/clientes.ts
+++ b/src/lib/painel/clientes.ts
@@ -1,8 +1,10 @@
-import type { ClienteDoPainel } from '../api/tipos';
+import type { ClienteDoPainel, PedidosDoCliente } from '../api/tipos';
 import type { ResultadoDoEnvio } from '../api/email';
 import { normalizar } from '../busca/normalizar';
 import { normalizarCnpj } from '../pedido/cnpj';
 import { NOME_DA_CATEGORIA, type CategoriaDePreco } from '../precos/categorias';
+import { dataCurta } from '../texto/datas';
+import { plural } from '../texto/plural';
 
 /** Os pedidos de cadastro esperando a loja, do mais antigo para o mais novo. */
 export function pedidosPendentes(clientes: readonly ClienteDoPainel[]): ClienteDoPainel[] {
@@ -31,6 +33,17 @@ export function cnpjRepetidoEm(cliente: ClienteDoPainel, clientes: readonly Clie
   return clientes.filter((c) => c.id !== cliente.id && c.dados.cnpj === cliente.dados.cnpj).map((c) => c.dados.razaoSocial);
 }
 
+/** Na lista: "Último pedido: nº 42 · 03/11/2026", ou "Sem pedidos" (fase 8c). A data é a do horário da loja. */
+export function textoDoUltimoPedido(pedidos: PedidosDoCliente | undefined): string {
+  return pedidos ? `Último pedido: nº ${pedidos.ultimo.numero} · ${dataCurta(new Date(pedidos.ultimo.enviadoEm))}` : 'Sem pedidos';
+}
+
+/** Na ficha: "3 pedidos; o último, o nº 42, em 03/11/2026", ou que o cliente ainda não mandou nenhum. */
+export function textoDosPedidos(pedidos: PedidosDoCliente | undefined): string {
+  if (!pedidos) return 'Nenhum pedido enviado pelo site ainda.';
+  return `${pedidos.quantidade} ${plural(pedidos.quantidade, 'pedido', 'pedidos')}; o último, o nº ${pedidos.ultimo.numero}, em ${dataCurta(new Date(pedidos.ultimo.enviadoEm))}`;
+}
+
 /** O complemento dos avisos das ações que mandam e-mail (spec §7.5: se falhar, a ação vale e a loja avisa pelo WhatsApp). */
 export function textoDoEmail(resultado: ResultadoDoEnvio | undefined, email: string, qual: string): string {
   return resultado === 'enviado' ? `O e-mail ${qual} foi enviado para ${email}.` : 'O e-mail não foi enviado; avise o cliente pelo WhatsApp.';
````

````diff
diff --git a/src/lib/painel/teste-painel.ts b/src/lib/painel/teste-painel.ts
index 2f8a597..43d2ea7 100644
--- a/src/lib/painel/teste-painel.ts
+++ b/src/lib/painel/teste-painel.ts
@@ -7,7 +7,9 @@ import { conteudoExemplo } from '../conteudo/exemplo';
 import type { Precos } from '../precos/esquema';
 import { prepararBanco } from '../api/banco';
 import { inserirCliente } from '../api/clientes-no-banco';
+import { gravarPedido } from '../api/pedidos-no-banco';
 import { tratarApi } from '../api/roteador';
+import { VERSAO_DA_COPIA, type CopiaDoPedido } from '../pedido/copia';
 import { criarAmbienteComGithub, ORIGEM_DE_TESTE, SENHA_DE_TESTE } from '../api/teste-api';
 import type { Ambiente } from '../api/ambiente';
 import { criarClienteApi, type ClienteApi } from './api';
@@ -27,6 +29,8 @@ export type ServidorDeTeste = AmbienteComGithub & {
   clientes: ApiDeClientes;
   /** Grava direto no banco um pedido de cadastro pendente, como se tivesse vindo do site (fase 8b2). */
   pedidoDeCadastro(dados: DadosDoCliente): Promise<ClienteDoPainel>;
+  /** Grava direto no banco um pedido do cliente, como se ele o tivesse mandado pelo site (fase 8c); devolve o número. */
+  pedidoDoCliente(clienteId: number, enviadoEm?: number): Promise<number>;
   /** O commit que o `/versao.json` mostra (começa igual à cabeça do repositório; os testes o mudam para simular o build). */
   versaoNoAr: { commit: string | null };
   /** O cookie de sessão que o "navegador" guardou, ou `''`. */
@@ -39,6 +43,7 @@ export type ServidorDeTeste = AmbienteComGithub & {
 export async function criarServidorDeTeste(arquivos?: ArquivosIniciais, extras: Partial<Ambiente> = {}): Promise<ServidorDeTeste> {
   const ambiente = await criarAmbienteComGithub(arquivos, extras);
   let cookie = '';
+  let pedidosGravados = 0;
   const versaoNoAr: { commit: string | null } = { commit: ambiente.github.cabeca() };
   const buscar: ServidorDeTeste['buscar'] = async (entrada, init) => {
     const url = new URL(entrada, ORIGEM_DE_TESTE);
@@ -61,6 +66,11 @@ export async function criarServidorDeTeste(arquivos?: ArquivosIniciais, extras:
       await prepararBanco(ambiente.banco);
       return inserirCliente(ambiente.banco, { dados, situacao: 'pendente', categoria: null, emailConfirmado: true, agora: ambiente.deps.agora() });
     },
+    async pedidoDoCliente(clienteId, enviadoEm = ambiente.deps.agora()) {
+      await prepararBanco(ambiente.banco);
+      const copia: CopiaDoPedido = { versao: VERSAO_DA_COPIA, itens: [], unidades: 1, total: { centavos: 100, semPreco: false }, observacoes: '' };
+      return gravarPedido(ambiente.banco, { clienteId, identificador: `pedido-de-teste-${++pedidosGravados}-${enviadoEm}`, enviadoEm, copia });
+    },
     versaoNoAr,
     cookie: () => cookie,
     entrar: () => api.login(SENHA_DE_TESTE),
````

A lista e a ficha:

````diff
diff --git a/src/componentes/painel/TelaDeClientes.tsx b/src/componentes/painel/TelaDeClientes.tsx
index 2b8073d..ee2a9de 100644
--- a/src/componentes/painel/TelaDeClientes.tsx
+++ b/src/componentes/painel/TelaDeClientes.tsx
@@ -2,10 +2,10 @@
 
 import { useCallback, useEffect, useRef, useState } from 'react';
 import { DialogoConfirmacao } from '@/componentes/comum/DialogoConfirmacao';
-import type { ClienteDoPainel, ListaDeClientes } from '@/lib/api/tipos';
+import type { ClienteDoPainel, ListaDeClientes, PedidosDoCliente } from '@/lib/api/tipos';
 import { ErroDaApi } from '@/lib/painel/api';
 import { criarApiDeClientes, type ApiDeClientes } from '@/lib/painel/api-clientes';
-import { AVISOS, clientesDaLista, cnpjRepetidoEm, pedidosPendentes } from '@/lib/painel/clientes';
+import { AVISOS, clientesDaLista, cnpjRepetidoEm, pedidosPendentes, textoDoUltimoPedido } from '@/lib/painel/clientes';
 import { NOME_DA_CATEGORIA, type CategoriaDePreco } from '@/lib/precos/categorias';
 import { CartaoDePendente } from './CartaoDePendente';
 import { FichaDoCliente } from './FichaDoCliente';
@@ -19,8 +19,8 @@ type Falha = { mensagem: string; configuracao: boolean };
 const SEM_BANCO =
   'A lista de clientes ainda não foi ligada: falta o banco de dados na Cloudflare. O passo a passo está no guia de operação, em "Área do cliente".';
 
-/** Uma linha da lista: razão social, nome fantasia, cidade/UF, categoria e, se for o caso, o bloqueio. */
-function LinhaDoCliente({ cliente }: { cliente: ClienteDoPainel }) {
+/** Uma linha da lista: razão social, nome fantasia, cidade/UF, categoria, o último pedido e, se for o caso, o bloqueio. */
+function LinhaDoCliente({ cliente, pedidos }: { cliente: ClienteDoPainel; pedidos: PedidosDoCliente | undefined }) {
   const { dados } = cliente;
   return (
     <span className="block min-w-0">
@@ -30,6 +30,7 @@ function LinhaDoCliente({ cliente }: { cliente: ClienteDoPainel }) {
         {dados.cidade}/{dados.uf} · {cliente.categoria ? NOME_DA_CATEGORIA[cliente.categoria] : ''}
         {cliente.situacao === 'bloqueado' && <strong className="ml-2 border border-erro px-1 text-erro">Bloqueado</strong>}
       </span>
+      <span className="block font-mono text-xs uppercase text-cinza">{textoDoUltimoPedido(pedidos)}</span>
     </span>
   );
 }
@@ -158,6 +159,7 @@ export function TelaDeClientes({ api: apiDada }: { api?: ApiDeClientes }) {
         <FichaDoCliente
           key={ficha.cliente?.id ?? 'novo'}
           cliente={ficha.cliente}
+          pedidos={ficha.cliente ? lista.pedidos[String(ficha.cliente.id)] : undefined}
           todos={todos}
           api={api}
           aoVoltar={voltarDaFicha}
@@ -220,7 +222,7 @@ export function TelaDeClientes({ api: apiDada }: { api?: ApiDeClientes }) {
                     onClick={() => abrirFicha(cliente)}
                     className="flex min-h-11 w-full items-center gap-3 py-3 text-left hover:bg-white disabled:opacity-60"
                   >
-                    <LinhaDoCliente cliente={cliente} />
+                    <LinhaDoCliente cliente={cliente} pedidos={lista.pedidos[String(cliente.id)]} />
                     <span aria-hidden="true" className="ml-auto pr-1 text-xl text-marinho">
                       ›
                     </span>
````

````diff
diff --git a/src/componentes/painel/FichaDoCliente.tsx b/src/componentes/painel/FichaDoCliente.tsx
index 745836d..d066c36 100644
--- a/src/componentes/painel/FichaDoCliente.tsx
+++ b/src/componentes/painel/FichaDoCliente.tsx
@@ -2,11 +2,11 @@
 
 import { useEffect, useRef, useState, type FormEvent } from 'react';
 import { DialogoConfirmacao } from '@/componentes/comum/DialogoConfirmacao';
-import type { ClienteDoPainel } from '@/lib/api/tipos';
+import type { ClienteDoPainel, PedidosDoCliente } from '@/lib/api/tipos';
 import { CAMPOS_DO_CLIENTE, clienteVazio, dadosParaMostrar, validarDadosDoCliente, type CampoDoCliente, type DadosDoCliente } from '@/lib/clientes/dados';
 import { ErroDaApi } from '@/lib/painel/api';
 import type { ApiDeClientes } from '@/lib/painel/api-clientes';
-import { AVISOS, cnpjRepetidoEm } from '@/lib/painel/clientes';
+import { AVISOS, cnpjRepetidoEm, textoDosPedidos } from '@/lib/painel/clientes';
 import { UFS } from '@/lib/pedido/lojista';
 import { CATEGORIAS_DE_PRECO, NOME_DA_CATEGORIA, type CategoriaDePreco } from '@/lib/precos/categorias';
 import { dataHoraCurta } from '@/lib/texto/datas';
@@ -15,6 +15,8 @@ import { AVISO, BOTAO_PERIGO, BOTAO_PRIMARIO, BOTAO_SECUNDARIO, CAMPO, CARTAO, E
 type Props = {
   /** `null` cadastra um cliente novo. */
   cliente: ClienteDoPainel | null;
+  /** Quantos pedidos o cliente mandou pelo site e o último (fase 8c); `undefined` se nunca pediu. */
+  pedidos?: PedidosDoCliente;
   /** Todos os clientes, para o aviso de CNPJ repetido. */
   todos: readonly ClienteDoPainel[];
   api: ApiDeClientes;
@@ -42,7 +44,7 @@ const LARGURA: Record<CampoDoCliente, string> = {
 const SITUACAO = { pendente: 'Pedido de cadastro, aguardando aprovação', ativo: 'Ativo', bloqueado: 'Bloqueado: não entra no site' };
 
 /** A ficha do cliente (spec da fase 8, §7.5): todos os dados, a categoria, o bloqueio e a exclusão. Cadastra também um cliente novo. */
-export function FichaDoCliente({ cliente, todos, api, aoVoltar, aoPerderASessao }: Props) {
+export function FichaDoCliente({ cliente, pedidos, todos, api, aoVoltar, aoPerderASessao }: Props) {
   const novo = cliente === null;
   const pendente = cliente?.situacao === 'pendente';
   const [dados, setDados] = useState<DadosDoCliente>(() => (cliente ? dadosParaMostrar(cliente.dados) : clienteVazio()));
@@ -108,6 +110,12 @@ export function FichaDoCliente({ cliente, todos, api, aoVoltar, aoPerderASessao
           <dd>{SITUACAO[cliente.situacao]}</dd>
           <dt className={ROTULO}>{pendente ? 'Pedido em' : 'Cadastrado em'}</dt>
           <dd>{dataHoraCurta(new Date(cliente.criadoEm))}</dd>
+          {!pendente && (
+            <>
+              <dt className={ROTULO}>Pedidos</dt>
+              <dd>{textoDosPedidos(pedidos)}</dd>
+            </>
+          )}
           {!cliente.emailConfirmado && (
             <>
               <dt className={ROTULO}>E-mail</dt>
````

- [ ] **Passo 4: rode e veja passar**

```bash
npx tsc --noEmit
npx vitest run src/lib/api/clientes.test.ts src/lib/painel/clientes.test.ts src/lib/painel/api-clientes.test.ts src/componentes/painel/TelaDeClientes.test.tsx src/componentes/painel/FichaDoCliente.test.tsx
npx vitest run
```

Esperado: `tsc` sem saída; `Test Files  5 passed (5)` e `Tests  45 passed (45)`; na suíte inteira, `Test Files  204 passed (204)` e `Tests  1966 passed (1966)`.

- [ ] **Passo 5: commit**

```bash
git add -A
git commit -m "feat: a lista de clientes do painel mostra o último pedido, e a ficha, quantos pedidos o cliente tem"
```

---

### Task 5: o site grava no histórico (a API, o que o navegador lembra do envio e as tentativas)

A parte do site que não é tela:
- **A API do site** (`ApiDoSite`) ganha `gravarPedido(pedido, { keepalive })`, `historico(pagina)` e `pedido(numero)`. `pedirNaApi` ganha a opção `keepalive`, que deixa a gravação terminar mesmo que o celular troque de aplicativo logo depois do clique (o corpo vai até 64 KB; o servidor aceita até 48 KB). Um 401 em qualquer uma apaga o sinal, como nas outras.
- **O que o navegador lembra** (`pc-envios-v1`, `src/lib/pedido/envios.ts`): para cada envio, o identificador, o e-mail da conta, os produtos com as quantidades, as observações, a hora do toque e o estado (`pendente` ou `gravado`). **Nunca preço.**
  - O **identificador** é novo a cada pedido diferente e o mesmo enquanto os produtos e as quantidades forem os mesmos (em qualquer ordem): reenviar o mesmo pedido, por exemplo depois de "Não, manter", grava por cima. As observações não contam para "o pedido mudou". Só vale para a mesma conta.
  - **`pendente`** é o que não entrou no histórico: vale tentar de novo por 24 horas, e só a conta que enviou o vê. **`gravado`** fica só para evitar duplicar, sem as observações, até o pedido mudar ou ser limpo. Guarda no máximo 5 envios pendentes. Sem `localStorage` (modo privado), vive só na página.
- **As tentativas** (`gravar-no-historico.ts`): `enviarAoHistorico` anota o envio e chama a API **antes de qualquer espera** (o clique continua síncrono), com `keepalive`; uma falha só deixa o envio pendente. `tentarPendentes` repete o que ficou pendente com o mesmo identificador e a data do toque: 401 (sessão acabou) e 429 (limite) param tudo, 400 (nada do pedido está mais no catálogo) descarta o envio, o resto continua pendente.
- **A guarda de vazamento** (`sem-preco-no-navegador.test.ts`) passa a aceitar `envios.ts` como terceiro arquivo do site que usa o armazenamento do navegador.

**Arquivos:**
- Criar: `src/lib/pedido/envios.ts`, `src/lib/pedido/gravar-no-historico.ts`
- Modificar: `src/lib/painel/api.ts`, `src/lib/clientes/api-do-site.ts`
- Testes: criar `src/lib/pedido/envios.test.ts`, `src/lib/pedido/gravar-no-historico.test.ts`; modificar `src/lib/clientes/api-do-site.test.ts`, `src/lib/clientes/sem-preco-no-navegador.test.ts`

**Interfaces:**
- Consome: `PedidoParaGravar`, `PedidoGravado`, `PaginaDePedidos` e `PedidoDoHistorico` (Task 1); as rotas das Tasks 2 e 3; `ErroDaApi`, `pedirNaApi` e `lerJsonDaApi`; `criarSiteDeTeste` (8b2).
- Produz:
  - `pedirNaApi(buscar, metodo, caminho, corpo?, { keepalive? })` (`painel/api.ts`);
  - `ApiDoSite.gravarPedido`, `.historico` e `.pedido` (`api-do-site.ts`);
  - `EnvioSalvo`, `ArmazemDeEnvios` (`registrar`, `marcarGravado`, `pendentes`, `descartar`, `esquecerGravados`, `apagarTudo`), `criarArmazemDeEnvios(obterArmazenamento, gerarIdentificador?)`, `armazemDeEnvios`, `assinaturaDosItens`, `novoIdentificador`, `CHAVE_DOS_ENVIOS`, `VALIDADE_DO_ENVIO_PENDENTE_MS` e `MAXIMO_DE_ENVIOS` (`envios.ts`);
  - `enviarAoHistorico({ api, envios, email, itens, observacoes, agora? })` e `tentarPendentes({ api, envios, email, agora? })` (`gravar-no-historico.ts`).

- [ ] **Passo 1: escreva os testes**

Crie `src/lib/pedido/envios.test.ts`:

````ts
import { describe, expect, it } from 'vitest';
import type { PedidoParaGravar } from '../api/tipos';
import { assinaturaDosItens, CHAVE_DOS_ENVIOS, criarArmazemDeEnvios, MAXIMO_DE_ENVIOS, VALIDADE_DO_ENVIO_PENDENTE_MS } from './envios';

const AGORA = Date.UTC(2026, 10, 3, 15, 0, 0);
const EMAIL = 'compras@boavista.com.br';
const COLEIRA = { produtoId: 'coleira-teste', quantidades: { 'n-02|preto': 10, 'n-03|azul': 5 } };
const CINTO = { produtoId: 'cinto-teste', quantidades: { _: 6 } };

/** Um localStorage de mentira, com o texto guardado à mostra. */
function armazenamentoFalso() {
  const guardado = new Map<string, string>();
  const storage = {
    getItem: (chave: string) => guardado.get(chave) ?? null,
    setItem: (chave: string, valor: string) => void guardado.set(chave, valor),
    removeItem: (chave: string) => void guardado.delete(chave),
  } as Storage;
  return { guardado, storage };
}

function criar() {
  const { guardado, storage } = armazenamentoFalso();
  let n = 0;
  const envios = criarArmazemDeEnvios(() => storage, () => `identificador-${String(++n).padStart(4, '0')}-0000`);
  return { envios, guardado, texto: () => guardado.get(CHAVE_DOS_ENVIOS) ?? '' };
}

describe('o que o site lembra dos envios para o histórico', () => {
  it('registra o envio como pendente, com um identificador novo, e guarda só os itens e as quantidades: nunca preço, valor nem categoria', () => {
    const { envios, texto } = criar();
    const envio = envios.registrar(EMAIL, [COLEIRA, CINTO], 'entregar na terça', AGORA);
    expect(envio).toEqual({ identificador: 'identificador-0001-0000', email: EMAIL, itens: [COLEIRA, CINTO], observacoes: 'entregar na terça', enviadoEm: AGORA, estado: 'pendente' });
    expect(Object.keys(JSON.parse(texto())[0]).sort()).toEqual(['email', 'enviadoEm', 'estado', 'identificador', 'itens', 'observacoes']);
    expect(texto()).not.toMatch(/R\$|preco|valor|total|centavos|categoria|lojista|atacado/i);
  });

  it('o mesmo pedido enviado de novo (mesmos itens e quantidades, em qualquer ordem) mantém o identificador, mesmo já gravado', () => {
    const { envios } = criar();
    const primeiro = envios.registrar(EMAIL, [COLEIRA, CINTO], 'a', AGORA);
    envios.marcarGravado(primeiro.identificador);
    const outraOrdem: PedidoParaGravar['itens'] = [{ produtoId: 'cinto-teste', quantidades: { _: 6 } }, { produtoId: 'coleira-teste', quantidades: { 'n-03|azul': 5, 'n-02|preto': 10 } }];
    const segundo = envios.registrar(EMAIL, outraOrdem, 'b', AGORA + 60_000);
    expect([segundo.identificador, segundo.observacoes, segundo.enviadoEm, segundo.estado]).toEqual([primeiro.identificador, 'b', AGORA + 60_000, 'pendente']);
  });

  it('quando o pedido muda, o identificador é outro; o que já foi gravado do pedido antigo some, e o que ficou pendente continua', () => {
    const { envios } = criar();
    const gravado = envios.registrar(EMAIL, [COLEIRA], '', AGORA);
    envios.marcarGravado(gravado.identificador);
    const pendente = envios.registrar(EMAIL, [CINTO], '', AGORA);
    const maisQuantidade = envios.registrar(EMAIL, [{ ...CINTO, quantidades: { _: 7 } }], '', AGORA);
    expect(new Set([gravado.identificador, pendente.identificador, maisQuantidade.identificador]).size).toBe(3);
    // O gravado (coleira) saiu quando o cinto foi enviado; o cinto de 6, que não foi gravado, ainda espera uma nova tentativa.
    expect(envios.pendentes(EMAIL, AGORA).map((e) => e.identificador)).toEqual([pendente.identificador, maisQuantidade.identificador]);
    expect(envios.registrar(EMAIL, [COLEIRA], '', AGORA).identificador).not.toBe(gravado.identificador);
  });

  it('outra conta nunca reaproveita o identificador nem recebe os pendentes de quem enviou', () => {
    const { envios } = criar();
    const daBoaVista = envios.registrar(EMAIL, [COLEIRA], '', AGORA);
    const daOutra = envios.registrar('outro@loja.com.br', [COLEIRA], '', AGORA);
    expect(daOutra.identificador).not.toBe(daBoaVista.identificador);
    expect(envios.pendentes('outro@loja.com.br', AGORA).map((e) => e.identificador)).toEqual([daOutra.identificador]);
    expect(envios.pendentes('ninguem@loja.com.br', AGORA)).toEqual([]);
  });

  it('só são pendentes os envios que ainda não foram gravados e têm menos de 24 horas; os vencidos são esquecidos', () => {
    const { envios, texto } = criar();
    const velho = envios.registrar(EMAIL, [COLEIRA], '', AGORA);
    const novo = envios.registrar(EMAIL, [CINTO], '', AGORA + VALIDADE_DO_ENVIO_PENDENTE_MS - 1000);
    const gravado = envios.registrar(EMAIL, [{ ...CINTO, quantidades: { _: 9 } }], '', AGORA + VALIDADE_DO_ENVIO_PENDENTE_MS - 1000);
    envios.marcarGravado(gravado.identificador);
    expect(envios.pendentes(EMAIL, AGORA + VALIDADE_DO_ENVIO_PENDENTE_MS - 1).map((e) => e.identificador)).toEqual([velho.identificador, novo.identificador]);
    expect(envios.pendentes(EMAIL, AGORA + VALIDADE_DO_ENVIO_PENDENTE_MS).map((e) => e.identificador)).toEqual([novo.identificador]);
    expect(texto()).not.toContain(velho.identificador);
  });

  it('marcar como gravado tira o envio dos pendentes e esquece as observações, mas guarda os itens para o reenvio não duplicar', () => {
    const { envios, texto } = criar();
    const envio = envios.registrar(EMAIL, [COLEIRA], 'dado pessoal na observação', AGORA);
    envios.marcarGravado(envio.identificador);
    expect(envios.pendentes(EMAIL, AGORA)).toEqual([]);
    expect(texto()).not.toContain('dado pessoal');
    expect(envios.registrar(EMAIL, [COLEIRA], '', AGORA).identificador).toBe(envio.identificador);
  });

  it('descartar tira um envio que nunca vai dar certo; "limpar pedido" tira os gravados e mantém os pendentes; sair apaga tudo', () => {
    const { envios, guardado } = criar();
    const a = envios.registrar(EMAIL, [COLEIRA], '', AGORA);
    const b = envios.registrar(EMAIL, [CINTO], '', AGORA);
    envios.descartar(a.identificador);
    expect(envios.pendentes(EMAIL, AGORA).map((e) => e.identificador)).toEqual([b.identificador]);
    const c = envios.registrar(EMAIL, [{ ...CINTO, quantidades: { _: 8 } }], '', AGORA);
    envios.marcarGravado(c.identificador);
    envios.esquecerGravados();
    expect(envios.pendentes(EMAIL, AGORA).map((e) => e.identificador)).toEqual([b.identificador]);
    expect(envios.registrar(EMAIL, [{ ...CINTO, quantidades: { _: 8 } }], '', AGORA).identificador).not.toBe(c.identificador);
    envios.apagarTudo();
    expect(guardado.has(CHAVE_DOS_ENVIOS)).toBe(false);
    expect(envios.pendentes(EMAIL, AGORA)).toEqual([]);
  });

  it(`guarda no máximo ${MAXIMO_DE_ENVIOS} envios pendentes, os mais novos`, () => {
    const { envios } = criar();
    const feitos = Array.from({ length: MAXIMO_DE_ENVIOS + 2 }, (_, i) => envios.registrar(EMAIL, [{ produtoId: 'cinto-teste', quantidades: { _: i + 1 } }], '', AGORA + i));
    const ficaram = envios.pendentes(EMAIL, AGORA + 10).map((e) => e.identificador);
    expect(ficaram).toEqual(feitos.slice(2).map((e) => e.identificador));
  });

  it('texto estragado ou com campos inválidos vira lista vazia, e um localStorage que falha não impede de lembrar na própria página', () => {
    const { envios, guardado } = criar();
    guardado.set(CHAVE_DOS_ENVIOS, '{não é json');
    expect(envios.pendentes(EMAIL, AGORA)).toEqual([]);
    guardado.set(CHAVE_DOS_ENVIOS, JSON.stringify([{ identificador: 'x', email: 7 }, null, 'texto', { identificador: 'identificador-0009-0000', email: EMAIL, itens: [COLEIRA], observacoes: '', enviadoEm: AGORA, estado: 'pendente' }]));
    expect(envios.pendentes(EMAIL, AGORA).map((e) => e.identificador)).toEqual(['identificador-0009-0000']);

    const quebrado = criarArmazemDeEnvios(
      () => {
        throw new Error('modo privado');
      },
      () => 'identificador-memoria-00',
    );
    const envio = quebrado.registrar(EMAIL, [COLEIRA], '', AGORA);
    expect(quebrado.pendentes(EMAIL, AGORA)).toEqual([envio]);
  });

  it('a assinatura do pedido não depende da ordem dos produtos nem das células', () => {
    expect(assinaturaDosItens([COLEIRA, CINTO])).toBe(assinaturaDosItens([CINTO, { produtoId: 'coleira-teste', quantidades: { 'n-03|azul': 5, 'n-02|preto': 10 } }]));
    expect(assinaturaDosItens([COLEIRA])).not.toBe(assinaturaDosItens([{ ...COLEIRA, quantidades: { 'n-02|preto': 10, 'n-03|azul': 6 } }]));
  });
});
````

Crie `src/lib/pedido/gravar-no-historico.test.ts`:

````ts
import { describe, expect, it, vi } from 'vitest';
import type { PedidoGravado, PedidoParaGravar } from '../api/tipos';
import { ErroDaApi } from '../painel/api';
import { criarArmazemDeEnvios } from './envios';
import { enviarAoHistorico, tentarPendentes } from './gravar-no-historico';

const AGORA = Date.UTC(2026, 10, 3, 15, 0, 0);
const EMAIL = 'compras@boavista.com.br';
const COLEIRA = { produtoId: 'coleira-teste', quantidades: { 'n-02|preto': 10 } };
const CINTO = { produtoId: 'cinto-teste', quantidades: { _: 6 } };

function armazem() {
  const guardado = new Map<string, string>();
  const storage = { getItem: (c: string) => guardado.get(c) ?? null, setItem: (c: string, v: string) => void guardado.set(c, v), removeItem: (c: string) => void guardado.delete(c) } as Storage;
  let n = 0;
  return criarArmazemDeEnvios(() => storage, () => `identificador-${String(++n).padStart(4, '0')}-0000`);
}

type Gravar = (pedido: PedidoParaGravar, opcoes?: { keepalive?: boolean }) => Promise<PedidoGravado>;
const apiQue = (gravar: Gravar) => ({ gravarPedido: vi.fn(gravar) });
const funciona: Gravar = async () => ({ numero: 1 });
const falha = (status: number, codigo: ErroDaApi['codigo'] = 'interno') => async () => {
  throw new ErroDaApi(status, codigo, 'não deu');
};

describe('enviarAoHistorico', () => {
  it('manda o pedido na hora (antes de qualquer espera, para o clique continuar síncrono), com keepalive, e marca como gravado', async () => {
    const envios = armazem();
    const api = apiQue(funciona);
    const promessa = enviarAoHistorico({ api, envios, email: EMAIL, itens: [COLEIRA, CINTO], observacoes: 'obs', agora: AGORA });
    // Nenhum await aconteceu ainda: a chamada à API já saiu.
    expect(api.gravarPedido).toHaveBeenCalledTimes(1);
    expect(api.gravarPedido).toHaveBeenCalledWith({ identificador: 'identificador-0001-0000', enviadoEm: AGORA, itens: [COLEIRA, CINTO], observacoes: 'obs' }, { keepalive: true });
    expect(await promessa).toBe('gravado');
    expect(envios.pendentes(EMAIL, AGORA)).toEqual([]);
  });

  it('se a gravação falha, o envio fica pendente para uma nova tentativa, e a falha não chega a quem clicou', async () => {
    const envios = armazem();
    expect(await enviarAoHistorico({ api: apiQue(falha(0, 'rede')), envios, email: EMAIL, itens: [CINTO], observacoes: '', agora: AGORA })).toBe('pendente');
    expect(envios.pendentes(EMAIL, AGORA)).toHaveLength(1);
  });

  it('reenviar o mesmo pedido manda o mesmo identificador (o servidor grava por cima)', async () => {
    const envios = armazem();
    const api = apiQue(funciona);
    await enviarAoHistorico({ api, envios, email: EMAIL, itens: [CINTO], observacoes: '', agora: AGORA });
    await enviarAoHistorico({ api, envios, email: EMAIL, itens: [CINTO], observacoes: 'depois', agora: AGORA + 5000 });
    expect(api.gravarPedido.mock.calls.map(([pedido]) => pedido.identificador)).toEqual(['identificador-0001-0000', 'identificador-0001-0000']);
  });
});

describe('tentarPendentes', () => {
  it('manda de novo o que ficou pendente, sem keepalive e com o mesmo identificador e a data do envio, e marca o que deu certo', async () => {
    const envios = armazem();
    await enviarAoHistorico({ api: apiQue(falha(0, 'rede')), envios, email: EMAIL, itens: [CINTO], observacoes: 'obs', agora: AGORA });
    const api = apiQue(funciona);
    const r = await tentarPendentes({ api, envios, email: EMAIL, agora: AGORA + 3_600_000 });
    expect(api.gravarPedido).toHaveBeenCalledWith({ identificador: 'identificador-0001-0000', enviadoEm: AGORA, itens: [CINTO], observacoes: 'obs' });
    expect([r.gravados.length, r.faltam.length]).toEqual([1, 0]);
    expect(envios.pendentes(EMAIL, AGORA + 3_600_000)).toEqual([]);
  });

  it('sem rede, ou com erro do servidor, o envio continua pendente e a tela sabe qual', async () => {
    const envios = armazem();
    await enviarAoHistorico({ api: apiQue(falha(0, 'rede')), envios, email: EMAIL, itens: [CINTO], observacoes: '', agora: AGORA });
    for (const status of [0, 500, 502]) {
      const r = await tentarPendentes({ api: apiQue(falha(status)), envios, email: EMAIL, agora: AGORA + 1000 });
      expect([status, r.gravados.length, r.faltam.map((e) => e.enviadoEm)]).toEqual([status, 0, [AGORA]]);
    }
  });

  it('sessão que acabou (401) ou limite de envios (429): continua pendente e não insiste com os outros', async () => {
    const envios = armazem();
    await enviarAoHistorico({ api: apiQue(falha(0, 'rede')), envios, email: EMAIL, itens: [CINTO], observacoes: '', agora: AGORA });
    await enviarAoHistorico({ api: apiQue(falha(0, 'rede')), envios, email: EMAIL, itens: [COLEIRA], observacoes: '', agora: AGORA });
    for (const status of [401, 429]) {
      const api = apiQue(falha(status));
      const r = await tentarPendentes({ api, envios, email: EMAIL, agora: AGORA + 1000 });
      expect([status, api.gravarPedido.mock.calls.length, r.faltam.length]).toEqual([status, 1, 2]);
    }
  });

  it('um pedido que o servidor recusa (400: nada dele está mais no catálogo) nunca vai dar certo: é descartado', async () => {
    const envios = armazem();
    await enviarAoHistorico({ api: apiQue(falha(0, 'rede')), envios, email: EMAIL, itens: [CINTO], observacoes: '', agora: AGORA });
    const r = await tentarPendentes({ api: apiQue(falha(400, 'pedido-invalido')), envios, email: EMAIL, agora: AGORA + 1000 });
    expect([r.gravados.length, r.faltam.length, r.descartados.length]).toEqual([0, 0, 1]);
    expect(envios.pendentes(EMAIL, AGORA + 1000)).toEqual([]);
  });

  it('só tenta o que é da conta que entrou, e passadas 24 horas desiste', async () => {
    const envios = armazem();
    await enviarAoHistorico({ api: apiQue(falha(0, 'rede')), envios, email: EMAIL, itens: [CINTO], observacoes: '', agora: AGORA });
    const api = apiQue(funciona);
    expect(await tentarPendentes({ api, envios, email: 'outro@loja.com.br', agora: AGORA + 1000 })).toEqual({ gravados: [], faltam: [], descartados: [] });
    expect(await tentarPendentes({ api, envios, email: EMAIL, agora: AGORA + 25 * 3_600_000 })).toEqual({ gravados: [], faltam: [], descartados: [] });
    expect(api.gravarPedido).not.toHaveBeenCalled();
  });
});
````

Aplique os testes da API do site e a guarda:

````diff
diff --git a/src/lib/clientes/api-do-site.test.ts b/src/lib/clientes/api-do-site.test.ts
index 69c5f39..d4ffea3 100644
--- a/src/lib/clientes/api-do-site.test.ts
+++ b/src/lib/clientes/api-do-site.test.ts
@@ -1,7 +1,7 @@
 import { describe, expect, it } from 'vitest';
 import { mudarSituacao } from '../api/clientes-no-banco';
 import { TOKEN_DO_TURNSTILE_DE_TESTE } from './turnstile';
-import { ErroDaApi } from './api-do-site';
+import { criarApiDoSite, ErroDaApi } from './api-do-site';
 import { criarSiteDeTeste } from './teste-site';
 
 const EMAIL = 'compras@boavista.com.br';
@@ -28,6 +28,36 @@ describe('a API do cliente no site', () => {
     expect([(erro as ErroDaApi).status, site.sinal.obter()]).toEqual([401, null]);
   });
 
+  it('grava o pedido (com keepalive, para terminar mesmo se a pessoa trocar de aplicativo), lista "Seus pedidos" e abre a cópia de um', async () => {
+    const site = await criarSiteDeTeste();
+    await site.cadastrar();
+    await site.entrarNoSite(EMAIL);
+    const inits: (RequestInit | undefined)[] = [];
+    const api = criarApiDoSite((entrada, init) => {
+      inits.push(init);
+      return site.buscar(entrada, init);
+    }, site.sinal);
+    const pedido = { identificador: 'a1b2c3d4-e5f6-7890-abcd-ef1234567890', enviadoEm: site.deps.agora(), itens: [{ produtoId: 'cinto-teste', quantidades: { _: 6 } }], observacoes: 'obs' };
+    expect(await api.gravarPedido(pedido, { keepalive: true })).toEqual({ numero: 1 });
+    expect(await api.gravarPedido(pedido)).toEqual({ numero: 1 });
+    expect(inits.map((init) => init?.keepalive ?? false)).toEqual([true, false]);
+    const pagina = await api.historico();
+    expect([pagina.total, pagina.pagina, pagina.pedidos[0]]).toEqual([1, 1, { numero: 1, enviadoEm: new Date(pedido.enviadoEm).toISOString(), unidades: 6, total: { centavos: 53400, semPreco: false } }]);
+    const detalhe = await api.pedido(1);
+    expect([detalhe.numero, detalhe.copia.observacoes, detalhe.copia.itens[0].quantidades]).toEqual([1, 'obs', { _: 6 }]);
+    expect(((await api.pedido(2).catch((e: unknown) => e)) as ErroDaApi).status).toBe(404);
+    expect((await api.historico(99)).pagina).toBe(1);
+  });
+
+  it('o 401 de qualquer rota de pedidos também apaga o sinal', async () => {
+    const site = await criarSiteDeTeste();
+    const cliente = await site.cadastrar();
+    await site.entrarNoSite(EMAIL);
+    await mudarSituacao(site.banco, cliente.id, 'ativo', 'bloqueado', null, site.deps.agora());
+    const erro = (await site.api.historico().catch((e: unknown) => e)) as ErroDaApi;
+    expect([erro.status, site.sinal.obter()]).toEqual([401, null]);
+  });
+
   it('salvar os dados atualiza o nome do sinal; excluir a conta apaga o sinal', async () => {
     const site = await criarSiteDeTeste();
     await site.cadastrar();
````

````diff
diff --git a/src/lib/clientes/sem-preco-no-navegador.test.ts b/src/lib/clientes/sem-preco-no-navegador.test.ts
index 1449055..92a2b6b 100644
--- a/src/lib/clientes/sem-preco-no-navegador.test.ts
+++ b/src/lib/clientes/sem-preco-no-navegador.test.ts
@@ -5,10 +5,11 @@ import { describe, expect, it } from 'vitest';
 /**
  * Os preços e os dados da conta ficam só na memória da página (spec da fase 8, §7.7): nada de localStorage, sessionStorage,
  * IndexedDB, Cache API ou cookie escrito pelo site para eles, para não ficarem num computador compartilhado depois de "Sair".
- * Só dois arquivos do site guardam algo no navegador: o pedido em montagem (sem preço nem dado da conta) e o sinal de quem entrou
- * (só o nome). O painel tem as suas próprias guardas (rascunho no IndexedDB).
+ * Só três arquivos do site guardam algo no navegador: o pedido em montagem (sem preço nem dado da conta), o sinal de quem entrou
+ * (só o nome) e os envios para o histórico (produtos e quantidades, sem preço; `envios.test.ts` confere). O painel tem as suas
+ * próprias guardas (rascunho no IndexedDB).
  */
-const PODEM_GUARDAR = ['src/lib/pedido/armazem.ts', 'src/lib/clientes/sinal.ts', 'src/lib/painel/', 'src/componentes/painel/', 'src/app/admin/'];
+const PODEM_GUARDAR = ['src/lib/pedido/armazem.ts', 'src/lib/pedido/envios.ts', 'src/lib/clientes/sinal.ts', 'src/lib/painel/', 'src/componentes/painel/', 'src/app/admin/'];
 
 const semComentarios = (codigo: string) => codigo.replace(/\/\*[\s\S]*?\*\/|\/\/.*$/gm, '');
 const GUARDA_NO_NAVEGADOR = /\b(?:localStorage|sessionStorage|indexedDB|caches)\b|document\.cookie/;
@@ -20,7 +21,7 @@ function codigo(pasta: string): string[] {
 }
 
 describe('o site não guarda preço nem conta no navegador', () => {
-  it('só o pedido em montagem e o sinal de quem entrou usam o armazenamento do navegador', () => {
+  it('só o pedido em montagem, o sinal de quem entrou e os envios para o histórico usam o armazenamento do navegador', () => {
     const arquivos = codigo('src').filter((arquivo) => !PODEM_GUARDAR.some((p) => arquivo.startsWith(p)));
     expect(arquivos.length).toBeGreaterThan(100);
     expect(arquivos.filter((arquivo) => GUARDA_NO_NAVEGADOR.test(semComentarios(fs.readFileSync(arquivo, 'utf8'))))).toEqual([]);
````

- [ ] **Passo 2: rode e veja falhar**

```bash
npx vitest run src/lib/pedido/envios.test.ts src/lib/pedido/gravar-no-historico.test.ts src/lib/clientes/api-do-site.test.ts src/lib/clientes/sem-preco-no-navegador.test.ts
```

Esperado: `Test Files  3 failed | 1 passed (4)` e `Tests  2 failed | 5 passed (7)`. A guarda de vazamento já passa (ela só ganha o arquivo novo na lista).

- [ ] **Passo 3: implemente**

Em `src/lib/painel/api.ts`, a opção `keepalive`:

````diff
diff --git a/src/lib/painel/api.ts b/src/lib/painel/api.ts
index ad52920..572a4eb 100644
--- a/src/lib/painel/api.ts
+++ b/src/lib/painel/api.ts
@@ -49,9 +49,13 @@ export type Buscar = (entrada: string, init?: RequestInit) => Promise<Response>;
 const MENSAGEM_REDE = 'Sem conexão com o servidor. Confira a internet e tente de novo.';
 const MENSAGEM_RESPOSTA = 'O servidor respondeu algo inesperado. Tente de novo.';
 
-/** Faz o pedido e transforma a recusa num `ErroDaApi` com a mensagem do servidor. A API da tela Clientes também usa. */
-export async function pedirNaApi(buscar: Buscar, metodo: 'GET' | 'POST', caminho: string, corpo?: unknown): Promise<Response> {
+/**
+ * Faz o pedido e transforma a recusa num `ErroDaApi` com a mensagem do servidor. A API da tela Clientes e a do site também usam.
+ * `keepalive` deixa o pedido terminar mesmo que a página seja fechada ou o celular troque de aplicativo (o corpo vai até 64 KB).
+ */
+export async function pedirNaApi(buscar: Buscar, metodo: 'GET' | 'POST', caminho: string, corpo?: unknown, opcoes: { keepalive?: boolean } = {}): Promise<Response> {
   const init: RequestInit = { method: metodo, credentials: 'same-origin', cache: 'no-store' };
+  if (opcoes.keepalive) init.keepalive = true;
   if (corpo !== undefined) {
     init.headers = { 'content-type': 'application/json' };
     init.body = JSON.stringify(corpo);
````

Em `src/lib/clientes/api-do-site.ts`, as três chamadas:

````diff
diff --git a/src/lib/clientes/api-do-site.ts b/src/lib/clientes/api-do-site.ts
index 2f7722b..8f153a4 100644
--- a/src/lib/clientes/api-do-site.ts
+++ b/src/lib/clientes/api-do-site.ts
@@ -1,4 +1,4 @@
-import type { ContaDoCliente, PedidoDeCadastro, PedidoDeCodigo, PrecosDoCliente, RespostaEntrar } from '../api/tipos';
+import type { ContaDoCliente, PaginaDePedidos, PedidoDeCadastro, PedidoDeCodigo, PedidoDoHistorico, PedidoGravado, PedidoParaGravar, PrecosDoCliente, RespostaEntrar } from '../api/tipos';
 import type { DadosDoCliente } from './dados';
 import { ErroDaApi, lerJsonDaApi, pedirNaApi, type Buscar } from '../painel/api';
 import { armazemDoSinal, type ArmazemDoSinal } from './sinal';
@@ -16,15 +16,24 @@ export type ApiDoSite = {
   precos(): Promise<PrecosDoCliente>;
   salvarDados(dados: DadosDoCliente, alteradoEm: string): Promise<ContaDoCliente>;
   excluirConta(): Promise<void>;
+  /**
+   * Grava no histórico o pedido que acabou de ir para o WhatsApp (fase 8c). Com `keepalive`, termina mesmo que a pessoa troque de
+   * aplicativo logo depois do clique; as tentativas seguintes, com a página aberta, não precisam.
+   */
+  gravarPedido(pedido: PedidoParaGravar, opcoes?: { keepalive?: boolean }): Promise<PedidoGravado>;
+  /** "Seus pedidos": 20 por página, do mais novo para o mais antigo. Uma página que não existe vira a mais próxima. */
+  historico(pagina?: number): Promise<PaginaDePedidos>;
+  /** A cópia de um pedido, como foi enviada. */
+  pedido(numero: number): Promise<PedidoDoHistorico>;
 };
 
 /**
  * Entrar grava o sinal no navegador; sair, excluir e qualquer 401 o apagam (a sessão acabou em outro lugar, ou a loja bloqueou).
  */
 export function criarApiDoSite(buscar: Buscar = (entrada, init) => fetch(entrada, init), sinal: ArmazemDoSinal = armazemDoSinal): ApiDoSite {
-  async function pedir(metodo: 'GET' | 'POST', rota: string, corpo?: unknown): Promise<Response> {
+  async function pedir(metodo: 'GET' | 'POST', rota: string, corpo?: unknown, opcoes?: { keepalive?: boolean }): Promise<Response> {
     try {
-      return await pedirNaApi(buscar, metodo, `/api/cliente/${rota}`, corpo);
+      return await pedirNaApi(buscar, metodo, `/api/cliente/${rota}`, corpo, opcoes);
     } catch (e) {
       if (e instanceof ErroDaApi && e.status === 401) sinal.apagar();
       throw e;
@@ -57,5 +66,8 @@ export function criarApiDoSite(buscar: Buscar = (entrada, init) => fetch(entrada
       await pedir('POST', 'excluir', {});
       sinal.apagar();
     },
+    gravarPedido: async (pedido, opcoes) => lerJsonDaApi<PedidoGravado>(await pedir('POST', 'pedidos', pedido, opcoes)),
+    historico: async (pagina = 1) => lerJsonDaApi<PaginaDePedidos>(await pedir('GET', `historico?pagina=${pagina}`)),
+    pedido: async (numero) => lerJsonDaApi<PedidoDoHistorico>(await pedir('GET', `pedido?numero=${numero}`)),
   };
 }
````

Crie `src/lib/pedido/envios.ts`:

````ts
import type { PedidoParaGravar } from '../api/tipos';

/** A chave dos envios no localStorage. */
export const CHAVE_DOS_ENVIOS = 'pc-envios-v1';
/** Um envio que não entrou no histórico é tentado de novo por até 24 horas (spec da fase 8, §8). */
export const VALIDADE_DO_ENVIO_PENDENTE_MS = 24 * 60 * 60 * 1000;
/** Mais envios pendentes que isto são um sinal de que a gravação não funciona: ficam os mais novos. */
export const MAXIMO_DE_ENVIOS = 5;

/**
 * Um pedido que foi para o WhatsApp, para o histórico (spec da fase 8, §8). Guarda só o que a pessoa montou: produtos e quantidades,
 * nunca preço nem valor (o servidor os calcula), e as observações enquanto o envio não entra no histórico.
 * - `pendente`: a gravação no histórico ainda não deu certo; vale tentar de novo por 24 horas.
 * - `gravado`: deu certo. Fica só para reenviar o mesmo pedido (por exemplo, depois de "Não, manter") com o mesmo identificador e não
 *   duplicar o histórico, até o pedido mudar ou ser limpo.
 */
export type EnvioSalvo = {
  identificador: string;
  /** A conta que enviou: só ela repete o envio, e outra conta no mesmo navegador nunca o vê. */
  email: string;
  itens: PedidoParaGravar['itens'];
  observacoes: string;
  /** Quando a pessoa tocou em enviar, em milissegundos desde 1970. */
  enviadoEm: number;
  estado: 'pendente' | 'gravado';
};

type Itens = PedidoParaGravar['itens'];

/** O mesmo pedido tem a mesma assinatura em qualquer ordem de produtos e de células. */
export function assinaturaDosItens(itens: Itens): string {
  return JSON.stringify(
    itens
      .map((item) => [item.produtoId, Object.entries(item.quantidades).sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))] as const)
      .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0)),
  );
}

/** Um identificador novo: UUID quando o navegador oferece (só em páginas seguras), senão 128 bits aleatórios em hexadecimal. */
export function novoIdentificador(): string {
  if (typeof crypto.randomUUID === 'function') return crypto.randomUUID();
  return Array.from(crypto.getRandomValues(new Uint8Array(16)), (byte) => byte.toString(16).padStart(2, '0')).join('');
}

export type ArmazemDeEnvios = {
  /**
   * Anota o envio que vai ser gravado, como pendente, e o devolve. O identificador é o do mesmo pedido já enviado por esta conta
   * (os mesmos produtos e quantidades), ou um novo. O que já foi gravado de outros pedidos deixa de ser lembrado.
   */
  registrar(email: string, itens: Itens, observacoes: string, agora: number): EnvioSalvo;
  /** A gravação deu certo: o envio sai dos pendentes. */
  marcarGravado(identificador: string): void;
  /** Os envios da conta que ainda não entraram no histórico e têm menos de 24 horas. Os vencidos são esquecidos. */
  pendentes(email: string, agora: number): EnvioSalvo[];
  /** O servidor recusou o pedido (nada dele está mais no catálogo): não adianta tentar de novo. */
  descartar(identificador: string): void;
  /** "Sim, limpar pedido": o que já foi gravado não precisa mais evitar duplicar. */
  esquecerGravados(): void;
  /** Sair e excluir a conta: nada do que ela mandou fica no navegador. */
  apagarTudo(): void;
};

const ehObjeto = (valor: unknown): valor is Record<string, unknown> => typeof valor === 'object' && valor !== null && !Array.isArray(valor);

function lerItens(valor: unknown): Itens | null {
  if (!Array.isArray(valor)) return null;
  const itens: Itens[number][] = [];
  for (const bruto of valor) {
    if (!ehObjeto(bruto) || typeof bruto.produtoId !== 'string' || !ehObjeto(bruto.quantidades)) return null;
    const quantidades: Record<string, number> = {};
    for (const [chave, n] of Object.entries(bruto.quantidades)) {
      if (typeof n !== 'number' || !Number.isInteger(n) || n < 1) return null;
      quantidades[chave] = n;
    }
    itens.push({ produtoId: bruto.produtoId, quantidades });
  }
  return itens;
}

/** Lê o texto do localStorage sem confiar nele: o que não tem a forma de um envio é jogado fora. */
function lerEnvios(texto: string | null): EnvioSalvo[] {
  if (!texto) return [];
  let lista: unknown;
  try {
    lista = JSON.parse(texto);
  } catch {
    return [];
  }
  if (!Array.isArray(lista)) return [];
  return lista.flatMap((bruto): EnvioSalvo[] => {
    if (!ehObjeto(bruto)) return [];
    const itens = lerItens(bruto.itens);
    const { identificador, email, observacoes, enviadoEm, estado } = bruto;
    if (typeof identificador !== 'string' || typeof email !== 'string' || typeof observacoes !== 'string' || typeof enviadoEm !== 'number' || !itens) return [];
    if (estado !== 'pendente' && estado !== 'gravado') return [];
    return [{ identificador, email, itens, observacoes, enviadoEm, estado }];
  });
}

const venceu = (envio: EnvioSalvo, agora: number) => envio.estado === 'pendente' && agora - envio.enviadoEm >= VALIDADE_DO_ENVIO_PENDENTE_MS;

export function criarArmazemDeEnvios(obterArmazenamento: () => Storage | null, gerarIdentificador: () => string = novoIdentificador): ArmazemDeEnvios {
  /** Sem localStorage (modo privado, cota cheia), os envios vivem só nesta página. */
  let naMemoria: EnvioSalvo[] = [];

  function ler(): EnvioSalvo[] {
    try {
      const local = obterArmazenamento();
      if (local) naMemoria = lerEnvios(local.getItem(CHAVE_DOS_ENVIOS));
    } catch {
      // fica o que a página já lembra
    }
    return naMemoria;
  }

  function gravar(lista: EnvioSalvo[]) {
    naMemoria = lista;
    try {
      const local = obterArmazenamento();
      if (!local) return;
      if (lista.length === 0) local.removeItem(CHAVE_DOS_ENVIOS);
      else local.setItem(CHAVE_DOS_ENVIOS, JSON.stringify(lista));
    } catch {
      // sem localStorage, o envio só é lembrado até a página fechar
    }
  }

  return {
    registrar(email, itens, observacoes, agora) {
      const vigentes = ler().filter((envio) => !venceu(envio, agora));
      const assinatura = assinaturaDosItens(itens);
      const igual = vigentes.find((envio) => envio.email === email && assinaturaDosItens(envio.itens) === assinatura);
      const envio: EnvioSalvo = { identificador: igual?.identificador ?? gerarIdentificador(), email, itens, observacoes, enviadoEm: agora, estado: 'pendente' };
      // Ficam os pendentes de outros pedidos (ainda esperam uma nova tentativa) e este envio; os gravados de outros pedidos saem.
      const outrosPendentes = vigentes.filter((e) => e.estado === 'pendente' && e.identificador !== envio.identificador);
      gravar([...outrosPendentes, envio].slice(-MAXIMO_DE_ENVIOS));
      return envio;
    },
    marcarGravado(identificador) {
      gravar(ler().map((envio) => (envio.identificador === identificador ? { ...envio, estado: 'gravado', observacoes: '' } : envio)));
    },
    pendentes(email, agora) {
      const vigentes = ler().filter((envio) => !venceu(envio, agora));
      if (vigentes.length !== ler().length) gravar(vigentes);
      return vigentes.filter((envio) => envio.estado === 'pendente' && envio.email === email);
    },
    descartar(identificador) {
      gravar(ler().filter((envio) => envio.identificador !== identificador));
    },
    esquecerGravados() {
      gravar(ler().filter((envio) => envio.estado === 'pendente'));
    },
    apagarTudo() {
      gravar([]);
    },
  };
}

/** Os envios do site: no localStorage do navegador. */
export const armazemDeEnvios = criarArmazemDeEnvios(() => (typeof window === 'undefined' ? null : window.localStorage));
````

Crie `src/lib/pedido/gravar-no-historico.ts`:

````ts
import type { PedidoGravado, PedidoParaGravar } from '../api/tipos';
import { ErroDaApi } from '../painel/api';
import type { ArmazemDeEnvios, EnvioSalvo } from './envios';

/** Só o que este arquivo pede da API do site. */
type ApiDeGravacao = { gravarPedido(pedido: PedidoParaGravar, opcoes?: { keepalive?: boolean }): Promise<PedidoGravado> };

const paraGravar = (envio: EnvioSalvo): PedidoParaGravar => ({ identificador: envio.identificador, enviadoEm: envio.enviadoEm, itens: envio.itens, observacoes: envio.observacoes });

/**
 * Grava no histórico o pedido que acaba de ir para o WhatsApp (spec da fase 8, §8). Roda dentro do clique de enviar: a chamada à API
 * sai antes de qualquer espera, com `keepalive` para terminar mesmo que o celular troque de aplicativo, e nada aqui atrasa o
 * WhatsApp nem mostra erro. Se a gravação falha, o envio fica pendente no navegador e é tentado de novo (`tentarPendentes`).
 */
export function enviarAoHistorico(entrada: { api: ApiDeGravacao; envios: ArmazemDeEnvios; email: string; itens: PedidoParaGravar['itens']; observacoes: string; agora?: number }): Promise<'gravado' | 'pendente'> {
  const envio = entrada.envios.registrar(entrada.email, entrada.itens, entrada.observacoes, entrada.agora ?? Date.now());
  return entrada.api.gravarPedido(paraGravar(envio), { keepalive: true }).then(
    () => {
      entrada.envios.marcarGravado(envio.identificador);
      return 'gravado';
    },
    () => 'pendente',
  );
}

export type ResultadoDasTentativas = { gravados: EnvioSalvo[]; faltam: EnvioSalvo[]; descartados: EnvioSalvo[] };

/**
 * Tenta de novo o que ficou sem entrar no histórico (ao abrir o pedido ou Minha conta), com o mesmo identificador. Sessão que acabou
 * (401) e limite de envios (429) param tudo: o resto também falharia. Um pedido recusado (400) nunca vai dar certo e é descartado.
 */
export async function tentarPendentes(entrada: { api: ApiDeGravacao; envios: ArmazemDeEnvios; email: string; agora?: number }): Promise<ResultadoDasTentativas> {
  const resultado: ResultadoDasTentativas = { gravados: [], faltam: [], descartados: [] };
  const pendentes = entrada.envios.pendentes(entrada.email, entrada.agora ?? Date.now());
  for (const [i, envio] of pendentes.entries()) {
    try {
      await entrada.api.gravarPedido(paraGravar(envio));
      entrada.envios.marcarGravado(envio.identificador);
      resultado.gravados.push(envio);
    } catch (e) {
      const status = e instanceof ErroDaApi ? e.status : 0;
      if (status === 400) {
        entrada.envios.descartar(envio.identificador);
        resultado.descartados.push(envio);
      } else {
        resultado.faltam.push(envio);
        if (status === 401 || status === 429) {
          resultado.faltam.push(...pendentes.slice(i + 1));
          break;
        }
      }
    }
  }
  return resultado;
}
````

- [ ] **Passo 4: rode e veja passar**

```bash
npx tsc --noEmit
npx vitest run src/lib/pedido/envios.test.ts src/lib/pedido/gravar-no-historico.test.ts src/lib/clientes/api-do-site.test.ts src/lib/clientes/sem-preco-no-navegador.test.ts
npx vitest run
```

Esperado: `tsc` sem saída; `Test Files  4 passed (4)` e `Tests  25 passed (25)`; na suíte inteira, `Test Files  206 passed (206)` e `Tests  1986 passed (1986)`.

- [ ] **Passo 5: commit**

```bash
git add -A
git commit -m "feat: o site lembra os envios para o histórico (sem preço) e os grava com keepalive, com nova tentativa por 24 horas"
```

---
### Task 6: o pedido de quem entrou grava no histórico no clique do WhatsApp, e o que não entrou é avisado

A página do pedido liga as peças da Task 5:
- **No clique:** `EnvioPedido` chama `cliente.aoEnviar()` logo depois de `window.open`, na mensagem curta e na longa (a que copia o texto e abre o WhatsApp sem texto). "Copiar pedido" não grava: só o envio pelo WhatsApp conta. Quem não entrou não tem `cliente`, então nada é gravado nem chamado.
- **`PaginaPedido`** monta o `aoEnviar` com o e-mail da conta, as observações de agora e **só os produtos que a mensagem leva** (os que o catálogo reconhece), com as quantidades como a pessoa as montou. Esvaziar o pedido ("Sim, limpar pedido", ou remover o último produto) faz o armazém esquecer os envios já gravados; os pendentes ficam. A página aceita `api` e `envios` por propriedade só para os testes.
- **`AvisoDoHistorico`:** ao abrir o pedido (também com o pedido vazio) ou Minha conta, avisa "Um pedido enviado em 03/11/2026 14:32 não entrou no seu histórico. Tentando de novo…", tenta com o mesmo identificador e diz quando entrou ("O pedido enviado em … entrou no seu histórico."), ou que vai tentar de novo na próxima vez, com o botão "Tentar agora". Um pedido que o servidor recusa (400) é descartado, com a explicação. Sem nada pendente, não aparece e não chama a API.
- **Sair e excluir a conta** apagam os envios lembrados (`criarApiDoSite` ganha o terceiro parâmetro, o armazém); um 401 não os apaga: a pessoa entra de novo e o envio ainda vale.
- **`esquecerGravados`** não escreve nada quando não há o que esquecer (toda abertura do pedido vazio passa por ele).

**Arquivos:**
- Criar: `src/componentes/pedido/AvisoDoHistorico.tsx`
- Modificar: `src/componentes/pedido/EnvioPedido.tsx`, `src/componentes/pedido/PaginaPedido.tsx`, `src/lib/clientes/api-do-site.ts`, `src/lib/pedido/envios.ts`
- Testes: criar `src/componentes/pedido/AvisoDoHistorico.test.tsx`; modificar `src/componentes/pedido/EnvioPedido.test.tsx`, `src/componentes/pedido/PaginaPedido.test.tsx`, `src/lib/clientes/api-do-site.test.ts`

**Interfaces:**
- Consome: `enviarAoHistorico`, `tentarPendentes`, `ArmazemDeEnvios`, `armazemDeEnvios` (Task 5); `criarApiDoSite`; `useAreaDoCliente` (8b3); `dataHoraCurta`.
- Produz:
  - `AvisoDoHistorico({ email, api, envios, aoGravar?, agora? })`;
  - `EnvioPedido`: `cliente.aoEnviar?: () => void`;
  - `PaginaPedido`: as propriedades `api` e `envios`;
  - `criarApiDoSite(buscar, sinal, envios)`.

- [ ] **Passo 1: escreva os testes**

Crie `src/componentes/pedido/AvisoDoHistorico.test.tsx`:

````tsx
// @vitest-environment jsdom
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { PedidoGravado, PedidoParaGravar } from '@/lib/api/tipos';
import { ErroDaApi } from '@/lib/painel/api';
import { criarArmazemDeEnvios } from '@/lib/pedido/envios';
import { AvisoDoHistorico } from './AvisoDoHistorico';

const EMAIL = 'compras@boavista.com.br';
// 17:32 em UTC é 14:32 em Capinzal.
const ENVIADO = Date.UTC(2026, 10, 3, 17, 32);
const DEPOIS = ENVIADO + 3_600_000;
const CINTO = { produtoId: 'cinto-teste', quantidades: { _: 6 } };

function armazem() {
  const guardado = new Map<string, string>();
  const storage = { getItem: (c: string) => guardado.get(c) ?? null, setItem: (c: string, v: string) => void guardado.set(c, v), removeItem: (c: string) => void guardado.delete(c) } as Storage;
  let n = 0;
  return criarArmazemDeEnvios(() => storage, () => `identificador-${String(++n).padStart(4, '0')}-0000`);
}

type Gravar = (pedido: PedidoParaGravar) => Promise<PedidoGravado>;
const erro = (status: number, codigo: ErroDaApi['codigo'] = 'interno') => new ErroDaApi(status, codigo, 'não deu');

describe('AvisoDoHistorico', () => {
  let envios: ReturnType<typeof armazem>;
  const gravarPedido = vi.fn<Gravar>();
  const aoGravar = vi.fn();
  const mostrar = (email = EMAIL) => render(<AvisoDoHistorico email={email} api={{ gravarPedido }} envios={envios} aoGravar={aoGravar} agora={() => DEPOIS} />);

  beforeEach(() => {
    envios = armazem();
    gravarPedido.mockReset().mockResolvedValue({ numero: 1 });
    aoGravar.mockReset();
  });

  it('sem nenhum envio pendente, não mostra nada e não chama a API', async () => {
    const { container } = mostrar();
    await Promise.resolve();
    expect(container).toBeEmptyDOMElement();
    expect(gravarPedido).not.toHaveBeenCalled();
  });

  it('avisa do pedido que não entrou, tenta de novo com o mesmo identificador e diz quando entrou', async () => {
    envios.registrar(EMAIL, [CINTO], 'obs', ENVIADO);
    mostrar();
    expect(screen.getByRole('status')).toHaveTextContent('Um pedido enviado em 03/11/2026 14:32 não entrou no seu histórico. Tentando de novo…');
    expect(await screen.findByText('O pedido enviado em 03/11/2026 14:32 entrou no seu histórico.')).toBeInTheDocument();
    expect(gravarPedido).toHaveBeenCalledWith({ identificador: 'identificador-0001-0000', enviadoEm: ENVIADO, itens: [CINTO], observacoes: 'obs' });
    expect(aoGravar).toHaveBeenCalledOnce();
    expect(envios.pendentes(EMAIL, DEPOIS)).toEqual([]);
  });

  it('se a nova tentativa falha, diz que tenta de novo na próxima vez, e "Tentar agora" repete', async () => {
    envios.registrar(EMAIL, [CINTO], '', ENVIADO);
    gravarPedido.mockRejectedValueOnce(erro(0, 'rede'));
    mostrar();
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Um pedido enviado em 03/11/2026 14:32 não entrou no seu histórico. Vamos tentar de novo na próxima vez que você abrir esta página.',
    );
    expect(aoGravar).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: 'Tentar agora' }));
    expect(await screen.findByText('O pedido enviado em 03/11/2026 14:32 entrou no seu histórico.')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Tentar agora' })).toBeNull();
    expect(aoGravar).toHaveBeenCalledOnce();
  });

  it('vários pedidos: diz quantos e quando foram enviados', async () => {
    envios.registrar(EMAIL, [CINTO], '', ENVIADO);
    envios.registrar(EMAIL, [{ ...CINTO, quantidades: { _: 7 } }], '', ENVIADO + 60_000);
    gravarPedido.mockRejectedValue(erro(500));
    mostrar();
    expect(await screen.findByRole('alert')).toHaveTextContent('2 pedidos enviados (03/11/2026 14:32 e 03/11/2026 14:33) não entraram no seu histórico.');
  });

  it('um pedido que o servidor recusa (os produtos saíram do catálogo) é descartado, com a explicação', async () => {
    envios.registrar(EMAIL, [CINTO], '', ENVIADO);
    gravarPedido.mockRejectedValue(erro(400, 'pedido-invalido'));
    mostrar();
    expect(await screen.findByText('Um pedido enviado em 03/11/2026 14:32 não pôde ser guardado no seu histórico: os produtos dele saíram do catálogo.')).toBeInTheDocument();
    expect(envios.pendentes(EMAIL, DEPOIS)).toEqual([]);
  });

  it('só tenta o que é da conta que entrou', async () => {
    envios.registrar('outro@loja.com.br', [CINTO], '', ENVIADO);
    const { container } = mostrar();
    await waitFor(() => expect(container).toBeEmptyDOMElement());
    expect(gravarPedido).not.toHaveBeenCalled();
  });
});
````

Aplique os demais:

````diff
diff --git a/src/componentes/pedido/EnvioPedido.test.tsx b/src/componentes/pedido/EnvioPedido.test.tsx
index 6bf5cbf..2e2d377 100644
--- a/src/componentes/pedido/EnvioPedido.test.tsx
+++ b/src/componentes/pedido/EnvioPedido.test.tsx
@@ -15,12 +15,15 @@ import { usePedido } from './usePedido';
 const produtos = gerarCatalogo(conteudoExemplo(), '2026-10-01T12:00:00.000Z').produtos;
 const WHATSAPP = '554935552636';
 
+/** O que a página do pedido faz para gravar no histórico depois do envio (fase 8c). */
+const aoEnviar = vi.fn();
+
 function Envio({ limiteMensagem, comPrecos = false }: { limiteMensagem?: number; comPrecos?: boolean }) {
   const pedido = usePedido();
   const valorizado = valorizarPedido(resumirPedido(pedido, produtos), { 'cinto-teste': { _: 8900 } });
   return (
     <EnvioPedido
-      cliente={comPrecos ? { conta: CLIENTE_VALIDO, itens: valorizado.itens, total: valorizado.total } : undefined}
+      cliente={comPrecos ? { conta: CLIENTE_VALIDO, itens: valorizado.itens, total: valorizado.total, aoEnviar } : undefined}
       itens={resumirPedido(pedido, produtos)}
       lojista={pedido.lojista}
       whatsapp={WHATSAPP}
@@ -61,6 +64,7 @@ describe('EnvioPedido', () => {
     armazemPedido.esquecer();
     armazemPedido.atualizar((p) => salvarItem(p, { produtoId: 'cinto-teste', nome: 'Cinto Teste', quantidades: { _: 6 } }));
     abrir.mockReset().mockReturnValue(null);
+    aoEnviar.mockReset();
     vi.spyOn(window, 'open').mockImplementation(abrir);
     escrever.mockReset().mockResolvedValue(undefined);
     Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: escrever } });
@@ -151,6 +155,26 @@ describe('EnvioPedido', () => {
     expect(String(escrever.mock.calls[0][0])).toContain('*Total: 6 un. em 1 produto · R$ 534,00*');
   });
 
+  it('de quem entrou: grava no histórico uma vez, no mesmo clique, depois de abrir o WhatsApp (mensagem curta ou longa)', () => {
+    const { unmount } = render(<Envio comPrecos />);
+    fireEvent.click(screen.getByRole('button', { name: 'Enviar pelo WhatsApp' }));
+    expect(aoEnviar).toHaveBeenCalledOnce();
+    expect(abrir.mock.invocationCallOrder[0]).toBeLessThan(aoEnviar.mock.invocationCallOrder[0]);
+    unmount();
+    aoEnviar.mockReset();
+    abrir.mockClear();
+    render(<Envio comPrecos limiteMensagem={50} />);
+    fireEvent.click(screen.getByRole('button', { name: 'Enviar pelo WhatsApp' }));
+    expect(aoEnviar).toHaveBeenCalledOnce();
+    expect(abrir.mock.invocationCallOrder[0]).toBeLessThan(aoEnviar.mock.invocationCallOrder[0]);
+  });
+
+  it('só o envio pelo WhatsApp grava no histórico: "Copiar pedido" não grava', () => {
+    render(<Envio comPrecos />);
+    fireEvent.click(screen.getByRole('button', { name: 'Copiar pedido' }));
+    expect(aoEnviar).not.toHaveBeenCalled();
+  });
+
   it('"Não, manter" fecha a pergunta e mantém o pedido', () => {
     render(<Envio />);
     preencher();
````

````diff
diff --git a/src/componentes/pedido/PaginaPedido.test.tsx b/src/componentes/pedido/PaginaPedido.test.tsx
index 8f38f98..85151d0 100644
--- a/src/componentes/pedido/PaginaPedido.test.tsx
+++ b/src/componentes/pedido/PaginaPedido.test.tsx
@@ -1,5 +1,5 @@
 // @vitest-environment jsdom
-import { fireEvent, render, screen, within } from '@testing-library/react';
+import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
 import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
 import type { PrecosDoCliente } from '@/lib/api/tipos';
 import { limparCacheIndice } from '@/lib/busca/carregar-indice';
@@ -8,6 +8,7 @@ import { CLIENTE_VALIDO } from '@/lib/clientes/teste-clientes';
 import { conteudoExemplo } from '@/lib/conteudo/exemplo';
 import { gerarCatalogo } from '@/lib/conteudo/indice';
 import { armazemPedido } from '@/lib/pedido/armazem';
+import { criarArmazemDeEnvios } from '@/lib/pedido/envios';
 import { definirLojista, salvarItem } from '@/lib/pedido/pedido';
 import { PaginaPedido } from './PaginaPedido';
 
@@ -176,6 +177,86 @@ describe('PaginaPedido para quem entrou', () => {
     expect(document.body.textContent).not.toMatch(/R\$|sob consulta/);
   });
 
+  describe('o histórico (fase 8c)', () => {
+    const IDENTIFICADOR = /^[A-Za-z0-9-]{16,64}$/;
+    const gravarPedido = vi.fn();
+    let envios: ReturnType<typeof criarArmazemDeEnvios>;
+    const comHistorico = () => <PaginaPedido whatsapp="554935552636" nomeLoja="Pacce Coleiras" hrefMontar="/linha/profissional" api={{ gravarPedido }} envios={envios} />;
+    const enviar = () => fireEvent.click(screen.getByRole('button', { name: 'Enviar pelo WhatsApp' }));
+
+    beforeEach(() => {
+      envios = criarArmazemDeEnvios(() => localStorage);
+      gravarPedido.mockReset().mockResolvedValue({ numero: 1 });
+    });
+
+    it('enviar grava o pedido no histórico logo depois de abrir o WhatsApp: produtos, quantidades e observações, sem preço nem categoria', async () => {
+      comPedido();
+      render(comHistorico());
+      await screen.findByRole('heading', { level: 3, name: 'Coleira Teste' });
+      digitar('Observações (opcional)', 'entregar na terça');
+      enviar();
+      expect(abrir).toHaveBeenCalledOnce();
+      expect(gravarPedido).toHaveBeenCalledOnce();
+      expect(abrir.mock.invocationCallOrder[0]).toBeLessThan(gravarPedido.mock.invocationCallOrder[0]);
+      const [pedido, opcoes] = gravarPedido.mock.calls[0];
+      expect(opcoes).toEqual({ keepalive: true });
+      expect(pedido.identificador).toMatch(IDENTIFICADOR);
+      expect(pedido.itens).toEqual([
+        { produtoId: 'coleira-teste', quantidades: { 'n-04|azul': 6, 'n-03|azul': 10 } },
+        { produtoId: 'cinto-teste', quantidades: { _: 6 } },
+      ]);
+      expect(pedido.observacoes).toBe('entregar na terça');
+      expect(JSON.stringify(pedido)).not.toMatch(/R\$|preco|valor|total|centavos|categoria|lojista|atacado/i);
+      // O clique não espera a gravação: o pedido continua na tela e a pergunta "Conseguiu enviar?" aparece na hora.
+      expect(screen.getByRole('dialog', { name: 'Conseguiu enviar?' })).toBeInTheDocument();
+    });
+
+    it('enviar de novo o mesmo pedido ("Não, manter") grava com o mesmo identificador; mudar o pedido dá outro', async () => {
+      comPedido();
+      render(comHistorico());
+      await screen.findByRole('heading', { level: 3, name: 'Coleira Teste' });
+      enviar();
+      fireEvent.click(within(screen.getByRole('dialog', { name: 'Conseguiu enviar?' })).getByRole('button', { name: 'Não, manter' }));
+      enviar();
+      act(() => void armazemPedido.atualizar((p) => salvarItem(p, { produtoId: 'cinto-teste', nome: 'Cinto Teste', quantidades: { _: 7 } })));
+      enviar();
+      const ids = gravarPedido.mock.calls.map(([pedido]) => pedido.identificador);
+      expect(ids[0]).toBe(ids[1]);
+      expect(ids[2]).not.toBe(ids[0]);
+    });
+
+    it('quem não entrou não grava nada nem chama a API ao enviar', async () => {
+      area.atual = { estado: 'anonimo' };
+      comPedido();
+      armazemPedido.atualizar((p) => definirLojista(p, { loja: 'Pet Shop Exemplo Ltda', cidade: 'Chapecó', uf: 'SC', comprador: 'Maria' }));
+      render(comHistorico());
+      await screen.findByRole('heading', { level: 3, name: 'Coleira Teste' });
+      enviar();
+      expect(abrir).toHaveBeenCalledOnce();
+      expect(gravarPedido).not.toHaveBeenCalled();
+      expect(localStorage.getItem('pc-envios-v1')).toBeNull();
+    });
+
+    it('um envio que não entrou no histórico é avisado e tentado de novo ao abrir a página, até com o pedido vazio', async () => {
+      envios.registrar('compras@boavista.com.br', [{ produtoId: 'cinto-teste', quantidades: { _: 6 } }], 'obs', Date.now() - 3_600_000);
+      render(comHistorico());
+      expect(screen.getByText('Seu pedido está vazio.')).toBeInTheDocument();
+      expect(await screen.findByText(/entrou no seu histórico\.$/)).toBeInTheDocument();
+      expect(gravarPedido).toHaveBeenCalledOnce();
+    });
+
+    it('esvaziar o pedido esquece o que já foi gravado (o próximo pedido nunca reaproveita o identificador)', async () => {
+      comPedido();
+      render(comHistorico());
+      await screen.findByRole('heading', { level: 3, name: 'Coleira Teste' });
+      enviar();
+      await waitFor(() => expect(localStorage.getItem('pc-envios-v1')).toContain('"gravado"'));
+      fireEvent.click(within(screen.getByRole('dialog', { name: 'Conseguiu enviar?' })).getByRole('button', { name: 'Sim, limpar pedido' }));
+      await screen.findByText('Seu pedido está vazio.');
+      expect(localStorage.getItem('pc-envios-v1')).toBeNull();
+    });
+  });
+
   it('enquanto os preços chegam, a página diz e ainda não oferece o envio; se não chegarem, oferece tentar de novo e o formulário de sempre', async () => {
     comPedido();
     area.atual = { estado: 'carregando' };
````

````diff
diff --git a/src/lib/clientes/api-do-site.test.ts b/src/lib/clientes/api-do-site.test.ts
index d4ffea3..6704e12 100644
--- a/src/lib/clientes/api-do-site.test.ts
+++ b/src/lib/clientes/api-do-site.test.ts
@@ -1,5 +1,6 @@
 import { describe, expect, it } from 'vitest';
 import { mudarSituacao } from '../api/clientes-no-banco';
+import { criarArmazemDeEnvios } from '../pedido/envios';
 import { TOKEN_DO_TURNSTILE_DE_TESTE } from './turnstile';
 import { criarApiDoSite, ErroDaApi } from './api-do-site';
 import { criarSiteDeTeste } from './teste-site';
@@ -49,6 +50,28 @@ describe('a API do cliente no site', () => {
     expect((await api.historico(99)).pagina).toBe(1);
   });
 
+  it('sair e excluir a conta apagam os envios que o navegador lembrava; um 401 não (a pessoa entra de novo e o envio ainda vale)', async () => {
+    const site = await criarSiteDeTeste();
+    const cliente = await site.cadastrar();
+    await site.entrarNoSite(EMAIL);
+    const envios = criarArmazemDeEnvios(() => site.armazenamento);
+    const api = criarApiDoSite(site.buscar, site.sinal, envios);
+    const lembrar = () => envios.registrar(EMAIL, [{ produtoId: 'cinto-teste', quantidades: { _: 6 } }], '', site.deps.agora());
+    const pendentes = () => envios.pendentes(EMAIL, site.deps.agora()).length;
+    lembrar();
+    await mudarSituacao(site.banco, cliente.id, 'ativo', 'bloqueado', null, site.deps.agora());
+    await api.conta().catch(() => {});
+    expect([site.sinal.obter(), pendentes()]).toEqual([null, 1]);
+    await mudarSituacao(site.banco, cliente.id, 'bloqueado', 'ativo', null, site.deps.agora());
+    await site.entrarNoSite(EMAIL);
+    await api.sair();
+    expect(pendentes()).toBe(0);
+    lembrar();
+    await site.entrarNoSite(EMAIL);
+    await api.excluirConta();
+    expect(pendentes()).toBe(0);
+  });
+
   it('o 401 de qualquer rota de pedidos também apaga o sinal', async () => {
     const site = await criarSiteDeTeste();
     const cliente = await site.cadastrar();
````

- [ ] **Passo 2: rode e veja falhar**

```bash
npx vitest run src/componentes/pedido/AvisoDoHistorico.test.tsx src/componentes/pedido/EnvioPedido.test.tsx src/componentes/pedido/PaginaPedido.test.tsx src/lib/clientes/api-do-site.test.ts
```

Esperado: `Test Files  4 failed (4)` e `Tests  6 failed | 27 passed (33)`.

- [ ] **Passo 3: implemente**

Crie `src/componentes/pedido/AvisoDoHistorico.tsx`:

````tsx
'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { AVISO, BOTAO_SECUNDARIO, ERRO } from '@/componentes/clientes/classes';
import type { ArmazemDeEnvios, EnvioSalvo } from '@/lib/pedido/envios';
import { tentarPendentes, type ResultadoDasTentativas } from '@/lib/pedido/gravar-no-historico';
import { dataHoraCurta } from '@/lib/texto/datas';

type Props = {
  /** A conta que entrou: só os envios dela são tentados. */
  email: string;
  api: Parameters<typeof tentarPendentes>[0]['api'];
  envios: ArmazemDeEnvios;
  /** Avisa quando algum envio entrou no histórico (Minha conta recarrega "Seus pedidos"). */
  aoGravar?: () => void;
  /** Só para testes. */
  agora?: () => number;
};

type Estado = { tipo: 'tentando'; pendentes: EnvioSalvo[] } | { tipo: 'resultado'; resultado: ResultadoDasTentativas };

const juntar = (textos: string[]) => (textos.length < 2 ? textos.join('') : `${textos.slice(0, -1).join(', ')} e ${textos.at(-1)}`);

/** "Um pedido enviado em 03/11/2026 14:32" ou "2 pedidos enviados (03/11/2026 14:32 e 03/11/2026 14:33)". */
function quais(envios: readonly EnvioSalvo[]): { sujeito: string; varios: boolean } {
  const datas = envios.map((e) => dataHoraCurta(new Date(e.enviadoEm)));
  return datas.length === 1 ? { sujeito: `Um pedido enviado em ${datas[0]}`, varios: false } : { sujeito: `${datas.length} pedidos enviados (${juntar(datas)})`, varios: true };
}

function naoEntrou(envios: readonly EnvioSalvo[]): string {
  const { sujeito, varios } = quais(envios);
  return `${sujeito} ${varios ? 'não entraram' : 'não entrou'} no seu histórico.`;
}

/**
 * O pedido que foi para o WhatsApp mas não entrou no histórico (a gravação falhou na hora) é avisado e tentado de novo ao abrir a
 * página do pedido ou Minha conta, com o mesmo identificador, por até 24 horas (spec da fase 8, §8). Sem nada pendente, não aparece.
 */
export function AvisoDoHistorico({ email, api, envios, aoGravar, agora = () => Date.now() }: Props) {
  const [estado, setEstado] = useState<Estado | null>(null);
  const vivo = useRef(true);

  const tentar = useCallback(async () => {
    const pendentes = envios.pendentes(email, agora());
    if (pendentes.length === 0) return;
    setEstado({ tipo: 'tentando', pendentes });
    const resultado = await tentarPendentes({ api, envios, email, agora: agora() });
    if (resultado.gravados.length > 0) aoGravar?.();
    if (vivo.current) setEstado({ tipo: 'resultado', resultado });
  }, [api, envios, email, aoGravar, agora]);

  // Uma vez por vez que a página abre (ou que entra outra conta): repetir é pelo botão. A função mais nova fica numa referência para
  // o efeito não rodar de novo só porque quem chamou trocou de `aoGravar`.
  const ultimaTentativa = useRef(tentar);
  ultimaTentativa.current = tentar;
  useEffect(() => {
    vivo.current = true;
    void ultimaTentativa.current();
    return () => {
      vivo.current = false;
    };
  }, [email]);

  if (!estado) return null;
  if (estado.tipo === 'tentando') {
    return (
      <p role="status" className={`${AVISO} mt-4`}>
        {naoEntrou(estado.pendentes)} Tentando de novo…
      </p>
    );
  }
  const { gravados, faltam, descartados } = estado.resultado;
  const datasGravadas = gravados.map((e) => dataHoraCurta(new Date(e.enviadoEm)));
  const recusados = descartados.length > 0 ? quais(descartados) : null;
  return (
    <div className="mt-4 grid gap-3">
      {faltam.length > 0 && (
        <div role="alert" className={ERRO}>
          <p>{naoEntrou(faltam)} Vamos tentar de novo na próxima vez que você abrir esta página.</p>
          <button type="button" onClick={() => void tentar()} className={`${BOTAO_SECUNDARIO} mt-3`}>
            Tentar agora
          </button>
        </div>
      )}
      {gravados.length > 0 && (
        <p role="status" className={AVISO}>
          {gravados.length === 1 ? `O pedido enviado em ${datasGravadas[0]} entrou no seu histórico.` : `Os ${gravados.length} pedidos enviados (${juntar(datasGravadas)}) entraram no seu histórico.`}
        </p>
      )}
      {recusados && (
        <p role="status" className={AVISO}>
          {recusados.sujeito} {recusados.varios ? 'não puderam ser guardados no seu histórico: os produtos deles saíram do catálogo.' : 'não pôde ser guardado no seu histórico: os produtos dele saíram do catálogo.'}
        </p>
      )}
    </div>
  );
}
````

No `EnvioPedido`, o `aoEnviar` depois de abrir o WhatsApp:

````diff
diff --git a/src/componentes/pedido/EnvioPedido.tsx b/src/componentes/pedido/EnvioPedido.tsx
index e246dfc..780766d 100644
--- a/src/componentes/pedido/EnvioPedido.tsx
+++ b/src/componentes/pedido/EnvioPedido.tsx
@@ -22,8 +22,9 @@ type Props = {
   /**
    * Quem entrou (spec da fase 8, §7.7): os dados da conta no lugar do formulário, e a mensagem com os valores. Sem isto, é o pedido
    * de sempre. Tudo já está na memória da página: o clique que abre o WhatsApp não espera nada.
+   * `aoEnviar` grava a cópia do pedido no histórico (fase 8c). Roda no mesmo clique, logo depois de abrir o WhatsApp, e não espera.
    */
-  cliente?: { conta: DadosDoCliente; itens: readonly ItemValorizado[]; total: Total };
+  cliente?: { conta: DadosDoCliente; itens: readonly ItemValorizado[]; total: Total; aoEnviar?: () => void };
   /** Só para testes: troca o LIMITE_MENSAGEM_WHATSAPP. */
   limiteMensagem?: number;
 };
@@ -88,12 +89,14 @@ export function EnvioPedido({ itens, lojista, whatsapp, nomeLoja, cliente, limit
     if (cabeNoLink(mensagem, limiteMensagem)) {
       const link = linkWhatsApp(whatsapp, mensagem);
       window.open(link, '_blank', 'noopener');
+      cliente?.aoEnviar?.();
       setEnvio({ link, mensagem, copia: 'nao-precisa' });
       return;
     }
     const link = linkWhatsApp(whatsapp);
     const copiando = copiarTexto(mensagem);
     window.open(link, '_blank', 'noopener');
+    cliente?.aoEnviar?.();
     setEnvio({ link, mensagem, copia: 'copiando' });
     copiando.then(
       () => setEnvio((atual) => (atual ? { ...atual, copia: 'copiada' } : atual)),
````

Na `PaginaPedido`, o envio, o aviso e a limpeza:

````diff
diff --git a/src/componentes/pedido/PaginaPedido.tsx b/src/componentes/pedido/PaginaPedido.tsx
index 90d28b3..bf23e89 100644
--- a/src/componentes/pedido/PaginaPedido.tsx
+++ b/src/componentes/pedido/PaginaPedido.tsx
@@ -5,10 +5,14 @@ import { useEffect, useState } from 'react';
 import { AvisoDosPrecos } from '@/componentes/clientes/AvisoDosPrecos';
 import { useAreaDoCliente } from '@/componentes/clientes/useAreaDoCliente';
 import { DialogoConfirmacao } from '@/componentes/comum/DialogoConfirmacao';
+import { AvisoDoHistorico } from './AvisoDoHistorico';
 import { carregarIndice } from '@/lib/busca/carregar-indice';
 import type { ProdutoIndice } from '@/lib/conteudo/indice';
+import { criarApiDoSite } from '@/lib/clientes/api-do-site';
 import { armazemDaArea } from '@/lib/clientes/area-na-memoria';
 import { armazemPedido } from '@/lib/pedido/armazem';
+import { armazemDeEnvios, type ArmazemDeEnvios } from '@/lib/pedido/envios';
+import { enviarAoHistorico } from '@/lib/pedido/gravar-no-historico';
 import { removerItem } from '@/lib/pedido/pedido';
 import { resumirPedido, type ResumoItem } from '@/lib/pedido/resumo';
 import { textoDoTotal, valorizarPedido } from '@/lib/pedido/valores';
@@ -17,7 +21,14 @@ import { EnvioPedido } from './EnvioPedido';
 import { ItemDoPedido } from './ItemDoPedido';
 import { useHidratado, usePedido, usePedidoPersistente } from './usePedido';
 
-type Props = { whatsapp: string; nomeLoja: string; hrefMontar: string };
+type Props = {
+  whatsapp: string;
+  nomeLoja: string;
+  hrefMontar: string;
+  /** Só para testes: a API que grava no histórico e o que o navegador lembra dos envios. */
+  api?: Parameters<typeof enviarAoHistorico>[0]['api'];
+  envios?: ArmazemDeEnvios;
+};
 type Catalogo = { tipo: 'carregando' } | { tipo: 'pronto'; produtos: ProdutoIndice[] } | { tipo: 'erro' };
 
 const MENSAGEM = 'mt-6 font-mono text-xs uppercase text-cinza';
@@ -25,7 +36,8 @@ const BOTAO =
   'inline-flex min-h-12 items-center bg-marinho px-6 text-sm font-extrabold uppercase tracking-wide text-white [font-stretch:80%] hover:bg-marinho/90';
 
 /** Página do pedido (spec §8.7): lista, totais, formulário do lojista e envio. */
-export function PaginaPedido({ whatsapp, nomeLoja, hrefMontar }: Props) {
+export function PaginaPedido({ whatsapp, nomeLoja, hrefMontar, api: apiDada, envios = armazemDeEnvios }: Props) {
+  const [api] = useState(() => apiDada ?? criarApiDoSite());
   const hidratado = useHidratado();
   const pedido = usePedido();
   const persistente = usePedidoPersistente();
@@ -47,18 +59,28 @@ export function PaginaPedido({ whatsapp, nomeLoja, hrefMontar }: Props) {
     if (temItens) carregar();
   }, [temItens]);
 
+  // Pedido esvaziado ("Sim, limpar pedido", ou todos os produtos removidos): o que já foi gravado no histórico não precisa mais evitar
+  // duplicar. O que ainda não entrou continua esperando a nova tentativa.
+  useEffect(() => {
+    if (hidratado && !temItens) envios.esquecerGravados();
+  }, [hidratado, temItens, envios]);
+
   const avisoMemoria = !persistente && (
     <p className="mt-4 border-l-4 border-marinho bg-amarelo-claro px-3 py-2 text-sm">
       O pedido não será salvo se você fechar a página.
     </p>
   );
 
+  // O envio que não entrou no histórico é avisado e tentado de novo também com o pedido vazio (a pessoa pode ter limpado o pedido).
+  const avisoDoHistorico = area.estado === 'pronto' && <AvisoDoHistorico email={area.conta.dados.email} api={api} envios={envios} />;
+
   const carregando = <p className={MENSAGEM}>Carregando o pedido…</p>;
   if (!hidratado) return carregando;
   if (!temItens) {
     return (
       <div className="mt-6">
         {avisoMemoria}
+        {avisoDoHistorico}
         <p className="mt-4 text-lg">Seu pedido está vazio.</p>
         <Link href={hrefMontar} className={`mt-6 ${BOTAO}`}>
           Montar pedido →
@@ -81,6 +103,8 @@ export function PaginaPedido({ whatsapp, nomeLoja, hrefMontar }: Props) {
   const itens = resumirPedido(pedido, catalogo.produtos);
   const unidades = itens.reduce((total, item) => total + item.total, 0);
   const valorizado = area.estado === 'pronto' ? valorizarPedido(itens, area.precos) : null;
+  // O que vai para o histórico é o que a pessoa montou (só os produtos que a mensagem leva): o servidor confere e calcula os valores.
+  const itensDoEnvio = pedido.itens.filter((item) => itens.some((resumo) => resumo.produto.id === item.produtoId)).map((item) => ({ produtoId: item.produtoId, quantidades: { ...item.quantidades } }));
 
   return (
     <div className="mt-8 grid gap-10 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)] lg:items-start">
@@ -89,6 +113,7 @@ export function PaginaPedido({ whatsapp, nomeLoja, hrefMontar }: Props) {
           Produtos
         </h2>
         {avisoMemoria}
+        {avisoDoHistorico}
         <ol className="mt-4 border-t-2 border-marinho">
           {itens.map((resumo, i) => (
             <ItemDoPedido key={resumo.produto.id} resumo={resumo} aoRemover={() => setRemovendo(resumo)} valorizado={valorizado?.itens[i]} />
@@ -117,7 +142,16 @@ export function PaginaPedido({ whatsapp, nomeLoja, hrefMontar }: Props) {
               lojista={pedido.lojista}
               whatsapp={whatsapp}
               nomeLoja={nomeLoja}
-              cliente={area.estado === 'pronto' && valorizado ? { conta: area.conta.dados, itens: valorizado.itens, total: valorizado.total } : undefined}
+              cliente={
+                area.estado === 'pronto' && valorizado
+                  ? {
+                      conta: area.conta.dados,
+                      itens: valorizado.itens,
+                      total: valorizado.total,
+                      aoEnviar: () => void enviarAoHistorico({ api, envios, email: area.conta.dados.email, itens: itensDoEnvio, observacoes: pedido.lojista.observacoes }),
+                    }
+                  : undefined
+              }
             />
           </>
         )}
````

Na API do site, sair e excluir esquecem os envios, e no armazém, `esquecerGravados` não escreve à toa:

````diff
diff --git a/src/lib/clientes/api-do-site.ts b/src/lib/clientes/api-do-site.ts
index 8f153a4..f8dc153 100644
--- a/src/lib/clientes/api-do-site.ts
+++ b/src/lib/clientes/api-do-site.ts
@@ -1,6 +1,7 @@
 import type { ContaDoCliente, PaginaDePedidos, PedidoDeCadastro, PedidoDeCodigo, PedidoDoHistorico, PedidoGravado, PedidoParaGravar, PrecosDoCliente, RespostaEntrar } from '../api/tipos';
 import type { DadosDoCliente } from './dados';
 import { ErroDaApi, lerJsonDaApi, pedirNaApi, type Buscar } from '../painel/api';
+import { armazemDeEnvios, type ArmazemDeEnvios } from '../pedido/envios';
 import { armazemDoSinal, type ArmazemDoSinal } from './sinal';
 
 export { ErroDaApi };
@@ -29,8 +30,13 @@ export type ApiDoSite = {
 
 /**
  * Entrar grava o sinal no navegador; sair, excluir e qualquer 401 o apagam (a sessão acabou em outro lugar, ou a loja bloqueou).
+ * Sair e excluir a conta também esquecem os envios para o histórico (fase 8c); um 401 não: a pessoa entra de novo e eles ainda valem.
  */
-export function criarApiDoSite(buscar: Buscar = (entrada, init) => fetch(entrada, init), sinal: ArmazemDoSinal = armazemDoSinal): ApiDoSite {
+export function criarApiDoSite(
+  buscar: Buscar = (entrada, init) => fetch(entrada, init),
+  sinal: ArmazemDoSinal = armazemDoSinal,
+  envios: ArmazemDeEnvios = armazemDeEnvios,
+): ApiDoSite {
   async function pedir(metodo: 'GET' | 'POST', rota: string, corpo?: unknown, opcoes?: { keepalive?: boolean }): Promise<Response> {
     try {
       return await pedirNaApi(buscar, metodo, `/api/cliente/${rota}`, corpo, opcoes);
@@ -49,8 +55,15 @@ export function criarApiDoSite(buscar: Buscar = (entrada, init) => fetch(entrada
       return resposta;
     },
     async sair() {
-      await pedir('POST', 'sair', {});
+      try {
+        await pedir('POST', 'sair', {});
+      } catch (e) {
+        // A sessão já tinha acabado (401): a pessoa quis sair, então nada do que ela mandou fica no navegador.
+        if (e instanceof ErroDaApi && e.status === 401) envios.apagarTudo();
+        throw e;
+      }
       sinal.apagar();
+      envios.apagarTudo();
     },
     async pedirCadastro(pedido) {
       await pedir('POST', 'cadastro', pedido);
@@ -65,6 +78,7 @@ export function criarApiDoSite(buscar: Buscar = (entrada, init) => fetch(entrada
     async excluirConta() {
       await pedir('POST', 'excluir', {});
       sinal.apagar();
+      envios.apagarTudo();
     },
     gravarPedido: async (pedido, opcoes) => lerJsonDaApi<PedidoGravado>(await pedir('POST', 'pedidos', pedido, opcoes)),
     historico: async (pagina = 1) => lerJsonDaApi<PaginaDePedidos>(await pedir('GET', `historico?pagina=${pagina}`)),
````

````diff
diff --git a/src/lib/pedido/envios.ts b/src/lib/pedido/envios.ts
index 3d2a1d9..a8af159 100644
--- a/src/lib/pedido/envios.ts
+++ b/src/lib/pedido/envios.ts
@@ -148,7 +148,10 @@ export function criarArmazemDeEnvios(obterArmazenamento: () => Storage | null, g
       gravar(ler().filter((envio) => envio.identificador !== identificador));
     },
     esquecerGravados() {
-      gravar(ler().filter((envio) => envio.estado === 'pendente'));
+      const todos = ler();
+      const pendentes = todos.filter((envio) => envio.estado === 'pendente');
+      // Sem nada gravado para esquecer, nem escreve: toda abertura do pedido vazio passa por aqui.
+      if (pendentes.length !== todos.length) gravar(pendentes);
     },
     apagarTudo() {
       gravar([]);
````

- [ ] **Passo 4: rode e veja passar**

```bash
npx tsc --noEmit
npx vitest run src/componentes/pedido/AvisoDoHistorico.test.tsx src/componentes/pedido/EnvioPedido.test.tsx src/componentes/pedido/PaginaPedido.test.tsx src/lib/clientes/api-do-site.test.ts
npx vitest run
```

Esperado: `tsc` sem saída; `Test Files  4 passed (4)` e `Tests  39 passed (39)`; na suíte inteira, `Test Files  207 passed (207)` e `Tests  2000 passed (2000)`.

- [ ] **Passo 5: commit**

```bash
git add -A
git commit -m "feat: o pedido de quem entrou grava no histórico no clique do WhatsApp, e o que não entrou é avisado e tentado de novo"
```

---

### Task 7: "Seus pedidos" em Minha conta, com a cópia de cada pedido e "Repetir"

A seção nova de Minha conta, entre os dados da empresa e "Acesso e privacidade":
- **A lista:** os pedidos do mais novo para o mais antigo, 20 por página ("← Mais novos", "Página 1 de 2", "Mais antigos →"), cada um com "Pedido nº 42", a data, as unidades e o total ("R$ 144,00 + itens sob consulta" quando falta preço). Sem pedidos, diz que ainda não há nenhum. Se a lista não carrega, avisa e oferece "Tentar de novo". Uma versão nova (`versao`) recarrega a primeira página: é assim que um pedido que acabou de entrar pelo `AvisoDoHistorico` aparece.
- **A cópia:** abre no lugar da lista, com "← Voltar para os pedidos" (o foco vai para o título do pedido, e, ao voltar, para o título "Seus pedidos"). Mostra cada produto com a REF, cada linha como no pedido ("Nº 02 (Ref. 1593): Preto 10" e "10 × R$ 7,80 = R$ 78,00"), o subtotal, o total, as observações e "Os valores são os do dia do envio.". Nunca a categoria.
- **"Repetir este pedido":** confere o catálogo de hoje (`reconciliar`, a mesma regra de qualquer pedido: o que saiu do catálogo fica de fora) e **põe no pedido atual só os produtos e as quantidades**: as observações não vão, e os dados que a pessoa digitou antes de entrar continuam. Se o pedido atual já tem produtos, pergunta antes: "Substituir o seu pedido atual?". Depois diz "O pedido nº 1 foi colocado no seu pedido, com os preços de hoje.", lista o que saiu e oferece "Ver o pedido →" (não navega sozinho). Se nada do pedido está mais no catálogo, ou o catálogo não baixa, o pedido atual não muda e a tela avisa.
- **Minha conta** monta `AvisoDoHistorico` e `SeusPedidos` juntos: quando o aviso grava um envio pendente, a lista recarrega.

**Arquivos:**
- Criar: `src/componentes/clientes/SeusPedidos.tsx`
- Modificar: `src/componentes/clientes/TelaDaConta.tsx`
- Testes: criar `src/componentes/clientes/SeusPedidos.test.tsx`; modificar `src/componentes/clientes/TelaDaConta.test.tsx`

**Interfaces:**
- Consome: `ApiDoSite.historico` e `.pedido` (Task 5); `itensDaCopia` (Task 1); `AvisoDoHistorico` e `armazemDeEnvios` (Tasks 5 e 6); `reconciliar` e `textoRemocao`, `carregarIndice`, `armazemPedido`, `textoLinha`, `textoDaConta`, `textoDoTotal`, `DialogoConfirmacao`.
- Produz: `SeusPedidos({ api, versao? })` e a propriedade `envios` da `TelaDaConta`.

- [ ] **Passo 1: escreva os testes**

Crie `src/componentes/clientes/SeusPedidos.test.tsx`:

````tsx
// @vitest-environment jsdom
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { PedidoParaGravar } from '@/lib/api/tipos';
import { limparCacheIndice } from '@/lib/busca/carregar-indice';
import { criarApiDoSite } from '@/lib/clientes/api-do-site';
import { armazemDoSinal } from '@/lib/clientes/sinal';
import { criarSiteDeTeste } from '@/lib/clientes/teste-site';
import { conteudoExemplo } from '@/lib/conteudo/exemplo';
import { gerarCatalogo } from '@/lib/conteudo/indice';
import { armazemPedido } from '@/lib/pedido/armazem';
import { definirLojista, salvarItem } from '@/lib/pedido/pedido';
import { SeusPedidos } from './SeusPedidos';

const EMAIL = 'compras@boavista.com.br';
const catalogo = gerarCatalogo(conteudoExemplo(), '2026-11-03T12:00:00.000Z');
const resposta = (corpo: unknown) => ({ ok: true, status: 200, json: async () => corpo }) as Response;

const COLEIRA = { produtoId: 'coleira-teste', quantidades: { 'n-02|preto': 10, 'n-03|azul': 5, 'n-04|azul': 2 } };
const CINTO = { produtoId: 'cinto-teste', quantidades: { _: 6 } };
vi.mock('next/navigation', () => ({ useRouter: () => ({ push: vi.fn(), replace: vi.fn() }), usePathname: () => '/conta' }));

/** Um cliente que entrou, com a API do site de verdade sobre o banco de mentira. */
async function entrou() {
  const site = await criarSiteDeTeste();
  await site.cadastrar();
  await site.entrarNoSite(EMAIL);
  const api = criarApiDoSite(site.buscar, site.sinal);
  // O relógio do servidor de mentira parte de 02/10/2026 15:00 UTC (12:00 em Capinzal): o pedido é enviado na hora do relógio dele.
  const enviar = (identificador: string, itens: PedidoParaGravar['itens'], extras: Partial<PedidoParaGravar> = {}) =>
    api.gravarPedido({ identificador: identificador.padEnd(16, '0'), enviadoEm: site.deps.agora(), itens, observacoes: '', ...extras });
  return { site, api, enviar };
}

const montar = (api: ReturnType<typeof criarApiDoSite>, versao = 0) => <SeusPedidos api={api} versao={versao} />;

describe('SeusPedidos', () => {
  beforeEach(() => {
    localStorage.clear();
    armazemPedido.esquecer();
    limparCacheIndice();
    act(() => armazemDoSinal.apagar());
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(resposta(catalogo)));
  });
  afterEach(() => vi.unstubAllGlobals());

  it('sem nenhum pedido, diz que ainda não há nenhum', async () => {
    const { api } = await entrou();
    render(montar(api));
    expect(await screen.findByText(/^Você ainda não mandou nenhum pedido pelo site\./)).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Seus pedidos', level: 2 })).toBeInTheDocument();
  });

  it('lista do mais novo para o mais antigo, com número, data, unidades e total; "sob consulta" onde falta preço', async () => {
    const { site, api, enviar } = await entrou();
    await enviar('primeiro', [COLEIRA, CINTO]);
    site.avancar(24 * 60 * 60 * 1000);
    await enviar('segundo', [CINTO]);
    render(montar(api));
    const itens = await screen.findAllByRole('button', { name: /^Pedido nº/ });
    expect(itens.map((b) => b.textContent)).toEqual([
      'Pedido nº 203/10/2026 12:00 · 6 un. · R$ 534,00›',
      'Pedido nº 102/10/2026 12:00 · 23 un. · R$ 653,00 + itens sob consulta›',
    ]);
  });

  it('20 por página: "Mais antigos →" leva à segunda e "← Mais novos" volta', async () => {
    const { api, enviar } = await entrou();
    for (let i = 0; i < 21; i++) await enviar(`pedido-${String(i).padStart(8, '0')}`, [{ produtoId: 'cinto-teste', quantidades: { _: i + 1 } }]);
    render(montar(api));
    expect(await screen.findAllByRole('button', { name: /^Pedido nº/ })).toHaveLength(20);
    expect(screen.getByText('Página 1 de 2')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: '← Mais novos' })).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Mais antigos →' }));
    await screen.findByText('Página 2 de 2');
    expect(screen.getAllByRole('button', { name: /^Pedido nº/ })).toHaveLength(1);
    fireEvent.click(screen.getByRole('button', { name: '← Mais novos' }));
    await screen.findByText('Página 1 de 2');
  });

  it('abrir um pedido mostra a cópia, com os valores do dia do envio e as observações; voltar leva à lista', async () => {
    const { api, enviar } = await entrou();
    await enviar('primeiro', [COLEIRA, CINTO], { observacoes: 'entregar na terça' });
    render(montar(api));
    fireEvent.click(await screen.findByRole('button', { name: /^Pedido nº 1/ }));
    const titulo = await screen.findByRole('heading', { name: 'Pedido nº 1', level: 3 });
    await waitFor(() => expect(titulo).toHaveFocus());
    expect(screen.getByText('Enviado em 02/10/2026 12:00')).toBeInTheDocument();
    expect(screen.getByText('Nº 02 (Ref. 1593): Preto 10')).toBeInTheDocument();
    expect(screen.getByText('10 × R$ 7,80 = R$ 78,00')).toBeInTheDocument();
    expect(screen.getByText('2 un. · preço sob consulta')).toBeInTheDocument();
    expect(screen.getByText('6 × R$ 89,00 = R$ 534,00')).toBeInTheDocument();
    expect(screen.getAllByText(/^Subtotal:/).map((p) => p.textContent)).toEqual(['Subtotal: 17 un. · R$ 119,00 + itens sob consulta', 'Subtotal: 6 un. · R$ 534,00']);
    expect(screen.getByText(/^Total:/)).toHaveTextContent('Total: 23 un. · R$ 653,00 + itens sob consulta');
    expect(screen.getByText('Obs.: entregar na terça')).toBeInTheDocument();
    expect(screen.getByText('Os valores são os do dia do envio.')).toBeInTheDocument();
    expect(document.body.textContent).not.toMatch(/lojista|atacado|categoria/i);
    fireEvent.click(screen.getByRole('button', { name: '← Voltar para os pedidos' }));
    expect(await screen.findAllByRole('button', { name: /^Pedido nº/ })).toHaveLength(1);
    // Voltar leva o foco ao título da lista, e não ao começo da página.
    await waitFor(() => expect(screen.getByRole('heading', { name: 'Seus pedidos', level: 2 })).toHaveFocus());
  });

  it('um pedido que não existe mais, ou a lista que não carrega, avisa e oferece tentar de novo', async () => {
    const { site, enviar } = await entrou();
    await enviar('primeiro', [CINTO]);
    const falha = vi.fn(async (entrada: string, init?: RequestInit) => (entrada.includes('historico') && falha.mock.calls.length === 1 ? Promise.reject(new Error('rede')) : site.buscar(entrada, init)));
    render(montar(criarApiDoSite(falha, site.sinal)));
    expect(await screen.findByRole('alert')).toHaveTextContent('Sem conexão com o servidor. Confira a internet e tente de novo.');
    fireEvent.click(screen.getByRole('button', { name: 'Tentar de novo' }));
    expect(await screen.findAllByRole('button', { name: /^Pedido nº/ })).toHaveLength(1);
    await site.banco.prepare('DELETE FROM pedidos').run();
    fireEvent.click(screen.getByRole('button', { name: /^Pedido nº 1/ }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Este pedido não existe.');
  });

  it('uma versão nova recarrega a primeira página (um pedido que acabou de entrar no histórico aparece)', async () => {
    const { api, enviar } = await entrou();
    const { rerender } = render(montar(api, 0));
    await screen.findByText(/^Você ainda não mandou nenhum pedido/);
    await enviar('primeiro', [CINTO]);
    rerender(montar(api, 1));
    expect(await screen.findAllByRole('button', { name: /^Pedido nº/ })).toHaveLength(1);
  });

  describe('Repetir', () => {
    async function abrirDetalhe() {
      const { api, enviar } = await entrou();
      await enviar('primeiro', [COLEIRA, CINTO], { observacoes: 'entregar na terça' });
      render(montar(api));
      fireEvent.click(await screen.findByRole('button', { name: /^Pedido nº 1/ }));
      await screen.findByRole('heading', { name: 'Pedido nº 1', level: 3 });
    }
    const repetir = () => fireEvent.click(screen.getByRole('button', { name: 'Repetir este pedido' }));

    it('com o pedido vazio, coloca as mesmas quantidades no pedido, sem as observações e sem mexer nos dados digitados, e leva ao pedido', async () => {
      armazemPedido.atualizar((p) => definirLojista(p, { loja: 'Loja digitada sem entrar' }));
      await abrirDetalhe();
      repetir();
      const aviso = await screen.findByRole('status');
      expect(aviso).toHaveTextContent('O pedido nº 1 foi colocado no seu pedido, com os preços de hoje.');
      expect(armazemPedido.obter().itens).toEqual([
        { produtoId: 'coleira-teste', nome: 'Coleira Teste', quantidades: COLEIRA.quantidades },
        { produtoId: 'cinto-teste', nome: 'Cinto Teste', quantidades: CINTO.quantidades },
      ]);
      expect(armazemPedido.obter().lojista).toMatchObject({ loja: 'Loja digitada sem entrar', observacoes: '' });
      expect(within(aviso).getByRole('link', { name: 'Ver o pedido →' })).toHaveAttribute('href', '/pedido');
    });

    it('com itens no pedido atual, pergunta antes de substituir; "Cancelar" mantém, "Substituir pedido" troca', async () => {
      armazemPedido.atualizar((p) => salvarItem(p, { produtoId: 'cinto-teste', nome: 'Cinto Teste', quantidades: { _: 1 } }));
      await abrirDetalhe();
      repetir();
      const dialogo = screen.getByRole('dialog', { name: 'Substituir o seu pedido atual?' });
      expect(dialogo).toHaveTextContent('O pedido que você está montando tem 1 produto. Repetir o pedido nº 1 troca os produtos dele pelos deste pedido, com os preços de hoje.');
      fireEvent.click(within(dialogo).getByRole('button', { name: 'Cancelar' }));
      expect(armazemPedido.obter().itens.map((i) => i.quantidades)).toEqual([{ _: 1 }]);
      repetir();
      fireEvent.click(within(screen.getByRole('dialog', { name: 'Substituir o seu pedido atual?' })).getByRole('button', { name: 'Substituir pedido' }));
      await screen.findByText(/foi colocado no seu pedido/);
      expect(armazemPedido.obter().itens.map((i) => i.produtoId)).toEqual(['coleira-teste', 'cinto-teste']);
    });

    it('o que saiu do catálogo fica de fora, e o aviso diz o quê', async () => {
      vi.stubGlobal('fetch', vi.fn().mockResolvedValue(resposta({ ...catalogo, produtos: catalogo.produtos.filter((p) => p.id !== 'cinto-teste') })));
      await abrirDetalhe();
      repetir();
      expect(await screen.findByRole('status')).toHaveTextContent('Cinto Teste foi removido porque saiu do catálogo.');
      expect(armazemPedido.obter().itens.map((i) => i.produtoId)).toEqual(['coleira-teste']);
    });

    it('se nada do pedido está mais no catálogo, o pedido atual não muda e o aviso diz', async () => {
      armazemPedido.atualizar((p) => salvarItem(p, { produtoId: 'cinto-teste', nome: 'Cinto Teste', quantidades: { _: 1 } }));
      vi.stubGlobal('fetch', vi.fn().mockResolvedValue(resposta({ ...catalogo, produtos: [] })));
      await abrirDetalhe();
      repetir();
      fireEvent.click(within(screen.getByRole('dialog', { name: 'Substituir o seu pedido atual?' })).getByRole('button', { name: 'Substituir pedido' }));
      expect(await screen.findByRole('alert')).toHaveTextContent('Nenhum produto deste pedido está mais no catálogo.');
      expect(armazemPedido.obter().itens.map((i) => i.quantidades)).toEqual([{ _: 1 }]);
    });

    it('catálogo que não baixa: avisa e não mexe no pedido', async () => {
      vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: false, status: 500, json: async () => ({}) }));
      await abrirDetalhe();
      repetir();
      expect(await screen.findByRole('alert')).toHaveTextContent('Não foi possível conferir o catálogo agora. Tente de novo.');
      expect(armazemPedido.obter().itens).toEqual([]);
    });
  });
});
````

Em `src/componentes/clientes/TelaDaConta.test.tsx`, aplique:

````diff
diff --git a/src/componentes/clientes/TelaDaConta.test.tsx b/src/componentes/clientes/TelaDaConta.test.tsx
index f75a3f9..ef3e6ef 100644
--- a/src/componentes/clientes/TelaDaConta.test.tsx
+++ b/src/componentes/clientes/TelaDaConta.test.tsx
@@ -7,6 +7,7 @@ import { armazemDoSinal } from '@/lib/clientes/sinal';
 import { CLIENTE_VALIDO } from '@/lib/clientes/teste-clientes';
 import { TOKEN_DO_TURNSTILE_DE_TESTE } from '@/lib/clientes/turnstile';
 import { criarSiteDeTeste } from '@/lib/clientes/teste-site';
+import { criarArmazemDeEnvios, type ArmazemDeEnvios } from '@/lib/pedido/envios';
 import { TelaDaConta } from './TelaDaConta';
 
 const substituir = vi.fn();
@@ -22,13 +23,13 @@ beforeEach(() => {
 });
 
 /** Um cliente que entrou pelo site: a API da tela usa o sinal de verdade do navegador. */
-async function entrou(semRedeParaSair = false) {
+async function entrou(semRedeParaSair = false, envios?: ArmazemDeEnvios) {
   const site = await criarSiteDeTeste();
   const cliente = await site.cadastrar();
   const api = criarApiDoSite((entrada, init) => (semRedeParaSair && entrada.endsWith('/sair') ? Promise.reject(new Error('rede')) : site.buscar(entrada, init)));
   await api.pedirCodigo({ email: EMAIL, finalidade: 'entrar', turnstile: TOKEN_DO_TURNSTILE_DE_TESTE });
   await act(async () => void (await api.entrar(EMAIL, (await site.ultimoCodigo(EMAIL))!)));
-  render(<TelaDaConta api={api} />);
+  render(<TelaDaConta api={api} envios={envios} />);
   await screen.findByRole('heading', { name: 'Dados da empresa' }, { timeout: 10_000 });
   return { site, cliente, api };
 }
@@ -42,6 +43,20 @@ describe('TelaDaConta', () => {
     expect(buscar).not.toHaveBeenCalled();
   });
 
+  it('"Seus pedidos" vem depois dos dados da empresa e antes de "Acesso e privacidade"', async () => {
+    await entrou();
+    expect(screen.getAllByRole('heading', { level: 2 }).map((h) => h.textContent)).toEqual(['Dados da empresa', 'Seus pedidos', 'Acesso e privacidade']);
+  });
+
+  it('um pedido que não tinha entrado no histórico é tentado de novo ao abrir Minha conta, e aparece em "Seus pedidos"', async () => {
+    const guardado = new Map<string, string>();
+    const envios = criarArmazemDeEnvios(() => ({ getItem: (c: string) => guardado.get(c) ?? null, setItem: (c: string, v: string) => void guardado.set(c, v), removeItem: (c: string) => void guardado.delete(c) }) as Storage);
+    envios.registrar(EMAIL, [{ produtoId: 'cinto-teste', quantidades: { _: 6 } }], '', Date.now() - 3_600_000);
+    await entrou(false, envios);
+    expect(await screen.findByText(/entrou no seu histórico\.$/)).toBeInTheDocument();
+    expect(await screen.findByRole('button', { name: /^Pedido nº 1/ }, { timeout: 10_000 })).toHaveTextContent('6 un. · R$ 534,00');
+  });
+
   it('mostra os dados com o e-mail e o CNPJ só para leitura, com a dica de falar com a loja', async () => {
     await entrou();
     expect(screen.getByText('Boa Vista Agro')).toBeInTheDocument();
````

- [ ] **Passo 2: rode e veja falhar**

```bash
npx vitest run src/componentes/clientes/SeusPedidos.test.tsx src/componentes/clientes/TelaDaConta.test.tsx
```

Esperado: `Test Files  2 failed (2)` e `Tests  2 failed | 8 passed (10)`.

- [ ] **Passo 3: implemente**

Crie `src/componentes/clientes/SeusPedidos.tsx`:

````tsx
'use client';

import Link from 'next/link';
import { useCallback, useEffect, useRef, useState } from 'react';
import { DialogoConfirmacao } from '@/componentes/comum/DialogoConfirmacao';
import type { PaginaDePedidos, PedidoDoHistorico } from '@/lib/api/tipos';
import { carregarIndice } from '@/lib/busca/carregar-indice';
import { ErroDaApi, type ApiDoSite } from '@/lib/clientes/api-do-site';
import { armazemPedido } from '@/lib/pedido/armazem';
import { itensDaCopia } from '@/lib/pedido/copia';
import { reconciliar, textoRemocao } from '@/lib/pedido/reconciliar';
import { textoLinha } from '@/lib/pedido/resumo';
import { textoDaConta, textoDoTotal } from '@/lib/pedido/valores';
import { plural } from '@/lib/texto/plural';
import { dataHoraCurta } from '@/lib/texto/datas';
import { usePedido } from '@/componentes/pedido/usePedido';
import { AVISO, BOTAO, BOTAO_SECUNDARIO, ERRO, LINK } from './classes';

type Props = {
  api: Pick<ApiDoSite, 'historico' | 'pedido'>;
  /** Sobe quando um pedido acaba de entrar no histórico (a nova tentativa de um envio pendente): a primeira página é carregada de novo. */
  versao?: number;
};

type Aviso = { texto: string; erro: boolean; remocoes?: string[]; verPedido?: boolean };

const mensagemDe = (e: unknown) => (e instanceof ErroDaApi ? e.message : 'Algo deu errado. Tente de novo.');

/**
 * "Seus pedidos" em Minha conta (spec da fase 8, §8): a lista dos pedidos que o cliente mandou pelo site, 20 por página, do mais novo
 * para o mais antigo; o detalhe, com a cópia como foi enviada (os valores são os do dia do envio); e "Repetir", que põe as mesmas
 * quantidades no pedido atual, depois de perguntar se ele já tem produtos, e conferindo o catálogo de hoje.
 */
export function SeusPedidos({ api, versao = 0 }: Props) {
  const pedidoAtual = usePedido();
  const [pagina, setPagina] = useState<PaginaDePedidos | null>(null);
  const [numeroDaPagina, setNumeroDaPagina] = useState(1);
  const [aberto, setAberto] = useState<PedidoDoHistorico | null>(null);
  const [aviso, setAviso] = useState<Aviso | null>(null);
  const [carregando, setCarregando] = useState(true);
  const [substituindo, setSubstituindo] = useState(false);
  const titulo = useRef<HTMLHeadingElement>(null);
  const tituloDoDetalhe = useRef<HTMLHeadingElement>(null);

  const carregar = useCallback(
    async (numero: number) => {
      setCarregando(true);
      setAviso(null);
      try {
        const lida = await api.historico(numero);
        setPagina(lida);
        setNumeroDaPagina(lida.pagina);
      } catch (e) {
        setAviso({ texto: mensagemDe(e), erro: true });
      } finally {
        setCarregando(false);
      }
    },
    [api],
  );

  // Ao abrir, e quando um envio pendente entra no histórico: a primeira página (a mais nova).
  useEffect(() => {
    void carregar(1);
  }, [carregar, versao]);

  async function abrir(numero: number) {
    setAviso(null);
    try {
      setAberto(await api.pedido(numero));
    } catch (e) {
      setAviso({ texto: mensagemDe(e), erro: true });
    }
  }

  // Abrir um pedido leva o foco ao título dele; voltar para a lista, ao título de "Seus pedidos".
  const voltou = useRef(false);
  useEffect(() => {
    if (aberto) tituloDoDetalhe.current?.focus();
    else if (voltou.current) {
      voltou.current = false;
      titulo.current?.focus();
    }
  }, [aberto]);

  async function repetir(copia: PedidoDoHistorico) {
    setSubstituindo(false);
    let produtos;
    try {
      produtos = (await carregarIndice()).produtos;
    } catch {
      return setAviso({ texto: 'Não foi possível conferir o catálogo agora. Tente de novo.', erro: true });
    }
    // O catálogo de hoje decide: o que saiu dele fica de fora, como na conferência de qualquer pedido.
    const { pedido, remocoes } = reconciliar({ ...armazemPedido.obter(), itens: itensDaCopia(copia.copia) }, produtos);
    if (pedido.itens.length === 0) return setAviso({ texto: 'Nenhum produto deste pedido está mais no catálogo.', erro: true });
    armazemPedido.atualizar((atual) => ({ ...atual, itens: pedido.itens }));
    setAviso({ texto: `O pedido nº ${copia.numero} foi colocado no seu pedido, com os preços de hoje.`, erro: false, remocoes: remocoes.map(textoRemocao), verPedido: true });
  }

  const quantosNoPedido = pedidoAtual.itens.length;
  const avisoNaTela = aviso && (
    <div role={aviso.erro ? 'alert' : 'status'} className={`${aviso.erro ? ERRO : AVISO} mt-3`}>
      <p>{aviso.texto}</p>
      {aviso.remocoes && aviso.remocoes.length > 0 && (
        <ul className="mt-1 list-disc pl-5">
          {aviso.remocoes.map((r) => (
            <li key={r}>{r}</li>
          ))}
        </ul>
      )}
      {aviso.verPedido && (
        <Link href="/pedido" className={`${LINK} mt-2 inline-flex min-h-11 items-center`}>
          Ver o pedido →
        </Link>
      )}
    </div>
  );

  if (aberto) {
    const { copia } = aberto;
    return (
      <section aria-labelledby="conta-pedidos" className="space-y-4 border-t-2 border-marinho pt-6">
        <h2 id="conta-pedidos" className="texto-secao text-2xl text-marinho">
          Seus pedidos
        </h2>
        <button
          type="button"
          onClick={() => {
            voltou.current = true;
            setAberto(null);
            setAviso(null);
          }}
          className="min-h-11 font-mono text-xs uppercase text-marinho underline"
        >
          ← Voltar para os pedidos
        </button>
        <h3 ref={tituloDoDetalhe} tabIndex={-1} className="texto-secao text-xl text-marinho">
          Pedido nº {aberto.numero}
        </h3>
        <p className="font-mono text-xs uppercase text-cinza">Enviado em {dataHoraCurta(new Date(aberto.enviadoEm))}</p>
        <ol className="border-t-2 border-marinho">
          {copia.itens.map((item) => (
            <li key={item.produtoId} className="border-b border-borda py-4">
              <h4 className="texto-cartao text-base leading-tight [overflow-wrap:anywhere]">
                {item.nome}
                {item.ref && <span className="ml-2 font-mono text-xs uppercase text-cinza">REF. {item.ref}</span>}
              </h4>
              <ul className="mt-2 space-y-0.5 font-mono text-xs [overflow-wrap:anywhere]">
                {item.linhas.map((linha, i) => (
                  <li key={i}>
                    {textoLinha(linha.linha)}
                    <span className="block font-semibold text-marinho">{textoDaConta(linha, false)}</span>
                  </li>
                ))}
              </ul>
              <p className="mt-2 font-mono text-[11px] uppercase text-cinza">
                Subtotal: <strong className="text-marinho">{item.unidades} un.</strong> · <strong className="text-marinho">{textoDoTotal(item.subtotal)}</strong>
              </p>
            </li>
          ))}
        </ol>
        <p className="font-mono text-sm uppercase text-marinho">
          Total: {copia.unidades} un. · <strong className="texto-secao font-sans text-2xl">{textoDoTotal(copia.total)}</strong>
        </p>
        {copia.observacoes && <p className="text-sm">Obs.: {copia.observacoes}</p>}
        <p className="text-sm text-cinza">Os valores são os do dia do envio.</p>
        <button type="button" onClick={() => (quantosNoPedido > 0 ? setSubstituindo(true) : void repetir(aberto))} className={BOTAO}>
          Repetir este pedido
        </button>
        {avisoNaTela}
        <DialogoConfirmacao
          aberto={substituindo}
          titulo="Substituir o seu pedido atual?"
          confirmar="Substituir pedido"
          aoConfirmar={() => void repetir(aberto)}
          aoFechar={() => setSubstituindo(false)}
        >
          <p>
            O pedido que você está montando tem {quantosNoPedido} {plural(quantosNoPedido, 'produto', 'produtos')}. Repetir o pedido nº {aberto.numero} troca os produtos dele pelos deste pedido, com os
            preços de hoje.
          </p>
        </DialogoConfirmacao>
      </section>
    );
  }

  return (
    <section aria-labelledby="conta-pedidos" className="space-y-3 border-t-2 border-marinho pt-6">
      <h2 id="conta-pedidos" ref={titulo} tabIndex={-1} className="texto-secao text-2xl text-marinho">
        Seus pedidos
      </h2>
      {avisoNaTela}
      {carregando && !pagina && (
        <p role="status" className="font-mono text-xs uppercase text-cinza">
          Carregando os seus pedidos…
        </p>
      )}
      {aviso?.erro && !pagina && (
        <button type="button" onClick={() => void carregar(numeroDaPagina)} className={BOTAO_SECUNDARIO}>
          Tentar de novo
        </button>
      )}
      {pagina && pagina.total === 0 && (
        <p className="text-sm">Você ainda não mandou nenhum pedido pelo site. Quando mandar um pelo WhatsApp, ele aparece aqui, e dá para repeti-lo com um toque.</p>
      )}
      {pagina && pagina.total > 0 && (
        <>
          <ul className="border-y-2 border-marinho">
            {pagina.pedidos.map((p) => (
              <li key={p.numero} className="border-t border-borda first:border-t-0">
                <button type="button" onClick={() => void abrir(p.numero)} className="flex min-h-11 w-full items-center gap-3 py-3 text-left hover:bg-white">
                  <span className="block min-w-0">
                    <span className="block font-semibold text-marinho">Pedido nº {p.numero}</span>
                    <span className="block font-mono text-xs uppercase text-cinza">
                      {dataHoraCurta(new Date(p.enviadoEm))} · {p.unidades} un. · {textoDoTotal(p.total)}
                    </span>
                  </span>
                  <span aria-hidden="true" className="ml-auto pr-1 text-xl text-marinho">
                    ›
                  </span>
                </button>
              </li>
            ))}
          </ul>
          {pagina.paginas > 1 && (
            <div className="flex flex-wrap items-center gap-2">
              <button type="button" disabled={carregando || pagina.pagina <= 1} onClick={() => void carregar(pagina.pagina - 1)} className={BOTAO_SECUNDARIO} hidden={pagina.pagina <= 1}>
                ← Mais novos
              </button>
              <span className="font-mono text-xs uppercase text-cinza">
                Página {pagina.pagina} de {pagina.paginas}
              </span>
              <button type="button" disabled={carregando || pagina.pagina >= pagina.paginas} onClick={() => void carregar(pagina.pagina + 1)} className={BOTAO_SECUNDARIO} hidden={pagina.pagina >= pagina.paginas}>
                Mais antigos →
              </button>
            </div>
          )}
        </>
      )}
    </section>
  );
}
````

Em `src/componentes/clientes/TelaDaConta.tsx`, a seção entra depois do formulário, com o aviso:

````diff
diff --git a/src/componentes/clientes/TelaDaConta.tsx b/src/componentes/clientes/TelaDaConta.tsx
index 096275a..5cf146f 100644
--- a/src/componentes/clientes/TelaDaConta.tsx
+++ b/src/componentes/clientes/TelaDaConta.tsx
@@ -4,12 +4,15 @@ import Link from 'next/link';
 import { useRouter } from 'next/navigation';
 import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
 import { DialogoConfirmacao } from '@/componentes/comum/DialogoConfirmacao';
+import { AvisoDoHistorico } from '@/componentes/pedido/AvisoDoHistorico';
 import type { ContaDoCliente } from '@/lib/api/tipos';
 import { criarApiDoSite, ErroDaApi, type ApiDoSite } from '@/lib/clientes/api-do-site';
 import { CAMPOS_DO_CLIENTE, dadosParaMostrar, validarDadosDoCliente, type CampoDoCliente, type DadosDoCliente } from '@/lib/clientes/dados';
 import { armazemDoSinal } from '@/lib/clientes/sinal';
+import { armazemDeEnvios, type ArmazemDeEnvios } from '@/lib/pedido/envios';
 import { CamposDoCliente } from './CamposDoCliente';
 import { AVISO, BOTAO, BOTAO_SECUNDARIO, ERRO, LINK } from './classes';
+import { SeusPedidos } from './SeusPedidos';
 
 const ENTRAR = '/entrar?voltar=%2Fconta';
 const COM_A_LOJA = 'Para mudar o e-mail ou o CNPJ, fale com a loja.';
@@ -20,9 +23,12 @@ type Aviso = { texto: string; erro: boolean; recarregar?: boolean };
  * "Minha conta" (spec da fase 8, §7.8): os dados da empresa, que o cliente corrige na hora (menos o e-mail e o CNPJ), "Sair" e
  * "Excluir minha conta". Sem o sinal de quem entrou, nem chama a API: vai direto para Entrar.
  */
-export function TelaDaConta({ api: apiDada }: { api?: ApiDoSite }) {
+export function TelaDaConta({ api: apiDada, envios = armazemDeEnvios }: { api?: ApiDoSite; envios?: ArmazemDeEnvios }) {
   const router = useRouter();
   const [api] = useState(() => apiDada ?? criarApiDoSite());
+  /** Sobe quando um envio que não tinha entrado no histórico entra: "Seus pedidos" carrega de novo. */
+  const [versaoDosPedidos, setVersaoDosPedidos] = useState(0);
+  const pedidoGravado = useCallback(() => setVersaoDosPedidos((v) => v + 1), []);
   const [conta, setConta] = useState<ContaDoCliente | null>(null);
   const [dados, setDados] = useState<DadosDoCliente | null>(null);
   const [tentou, setTentou] = useState(false);
@@ -149,6 +155,10 @@ export function TelaDaConta({ api: apiDada }: { api?: ApiDoSite }) {
           )}
         </div>
       )}
+      <div>
+        <AvisoDoHistorico email={conta.dados.email} api={api} envios={envios} aoGravar={pedidoGravado} />
+        <SeusPedidos api={api} versao={versaoDosPedidos} />
+      </div>
       <section aria-labelledby="conta-acesso" className="space-y-3 border-t-2 border-marinho pt-6">
         <h2 id="conta-acesso" className="texto-secao text-2xl text-marinho">
           Acesso e privacidade
````

- [ ] **Passo 4: rode e veja passar**

```bash
npx tsc --noEmit
npx vitest run src/componentes/clientes/SeusPedidos.test.tsx src/componentes/clientes/TelaDaConta.test.tsx
npx vitest run
```

Esperado: `tsc` sem saída; `Test Files  2 passed (2)` e `Tests  21 passed (21)`; na suíte inteira, `Test Files  208 passed (208)` e `Tests  2013 passed (2013)`.

- [ ] **Passo 5: olhe a tela**

Os testes não veem o layout. Depois de um `npm run build:teste`, suba o painel local (`PAINEL_SENHA=<senha de teste> PAINEL_ROTAS_DE_TESTE=1 PAINEL_CONTEUDO=scripts/fixtures/conteudo-inicial npm run painel:local`, porta 4175), cadastre um cliente pelo painel (`/admin`), entre pelo site em `/entrar` (o código do e-mail de mentira aparece em `http://127.0.0.1:4175/__teste/emails`), monte um pedido, envie e abra Minha conta. Confira em 1280, 390 e 320 px: a lista, a cópia do pedido (as linhas de `font-mono` e o total em fonte grande não passam da tela) e a janela "Substituir o seu pedido atual?". No protótipo as três larguras ficaram certas; "R$ 404,00 + itens sob consulta" quebra em duas linhas a 390 px, e isso é esperado. Encerre o servidor depois (o `node` da porta 4175).

- [ ] **Passo 6: commit**

```bash
git add -A
git commit -m "feat: Seus pedidos em Minha conta: a lista de 20 por página, a cópia de cada pedido e Repetir"
```

---

### Task 8: ponta a ponta do histórico

Nenhum código de produção: três testes que provam o fluxo todo no navegador, com o painel local (D1, Resend e Turnstile de mentira):
- **Lojista** (`e2e/painel/area-do-cliente.spec.ts`): cadastra um cliente pelo painel, entra, monta o pedido dos dois cintos (3 × R$ 95,00 e 6 × R$ 89,00 = R$ 819,00), envia pelo WhatsApp e confere que a gravação responde 200 sem dizer a categoria; que o navegador lembra do envio sem preço e esquece quando o pedido é limpo; que "Seus pedidos" mostra o pedido, abre a cópia (valores, observação, "Os valores são os do dia do envio"), passa no axe e cabe em 390 e 320 px; que "Repetir" coloca tudo de volta no pedido (e pergunta antes quando o pedido está cheio); e que o painel mostra "Último pedido: nº …" na lista e "1 pedido; o último, o nº …" na ficha.
- **A gravação que falha:** com a rota abortada, o WhatsApp abre do mesmo jeito e o envio fica pendente; Minha conta avisa e diz que tenta de novo; com a conexão de volta, "Tentar agora" grava, o pedido aparece em "Seus pedidos" e o navegador passa a lembrar dele como `gravado`.
- **Quem não entrou** (`e2e/area-do-cliente.spec.ts`, no computador e no celular): envia o pedido sem nenhuma chamada a `/api` e sem nada em `pc-envios-v1`.

**Arquivos:**
- Testes: modificar `e2e/painel/area-do-cliente.spec.ts`, `e2e/area-do-cliente.spec.ts`

**Interfaces:**
- Consome: tudo das Tasks 1 a 7; os ajudantes `interceptarSaidas`, `linksAbertos`, `preencherAteValer`, `semViolacoesGraves`, `semearPedido` (`e2e/apoio-pedido.ts`) e, no arquivo do painel, `cadastrarPeloPainel`, `excluirPeloPainel`, `entrarNoSite`, `gradeDe`, `larguraDoDocumento` (8b3).
- Produz: nada que outra tarefa use.

- [ ] **Passo 1: escreva os testes**

Aplique:

````diff
diff --git a/e2e/painel/area-do-cliente.spec.ts b/e2e/painel/area-do-cliente.spec.ts
index 2e430c7..9b34773 100644
--- a/e2e/painel/area-do-cliente.spec.ts
+++ b/e2e/painel/area-do-cliente.spec.ts
@@ -324,3 +324,132 @@ test('sair em Minha conta e entrar como outra pessoa, só clicando no site (sem
   await excluirPeloPainel(page, idLojista);
   await excluirPeloPainel(page, idAtacado);
 });
+
+// ---- Histórico e repetir pedido (fase 8c) ----
+// Mais dois clientes novos pelo painel, cada um com o seu e-mail (o limite é de 5 códigos por hora por e-mail).
+
+const EMAIL_HISTORICO = 'historico@ponta-a-ponta-cliente.test';
+const EMAIL_FALHA = 'falha-historico@ponta-a-ponta-cliente.test';
+
+/** Monta 3 cintos de eletricista (3 × R$ 95,00) e 6 de carpinteiro em couro (6 × R$ 89,00) e abre a página do pedido: R$ 819,00. */
+async function montarPedidoDosCintos(page: Page) {
+  await page.goto('/p/cinto-para-eletricista-em-couro-cromo');
+  let grade = gradeDe(page);
+  const adicionarEletricista = grade.getByRole('button', { name: 'Adicionar ao pedido (3 un.)' });
+  await preencherAteValer(grade.getByRole('textbox', { name: 'Quantidade' }), '3', adicionarEletricista);
+  await adicionarEletricista.click();
+  await expect(grade.getByRole('status')).toContainText('Adicionado ✓');
+  await page.goto('/p/cinto-para-carpinteiro-couro-cromo');
+  grade = gradeDe(page);
+  const adicionarCarpinteiro = grade.getByRole('button', { name: 'Adicionar ao pedido (6 un.)' });
+  await preencherAteValer(grade.getByRole('textbox', { name: 'Couro' }), '6', adicionarCarpinteiro);
+  await adicionarCarpinteiro.click();
+  await expect(grade.getByRole('status')).toContainText('Adicionado ✓');
+  await page.goto('/pedido');
+  await expect(page.getByRole('heading', { name: 'Dados da sua conta', level: 2 })).toBeVisible();
+  await expect(page.getByRole('main')).toContainText('Total: R$ 819,00');
+}
+
+test('Lojista: o pedido enviado entra em "Seus pedidos", abre com os valores do dia, aparece no painel e se repete', async ({ page, request }) => {
+  const id = await cadastrarPeloPainel(page, 'Loja Histórico Ltda', EMAIL_HISTORICO, 'lojista');
+  await interceptarSaidas(page);
+  await entrarNoSite(page, request, EMAIL_HISTORICO);
+  await expect(page.getByRole('heading', { name: 'Seus pedidos', level: 2 })).toBeVisible();
+  await expect(page.getByText(/^Você ainda não mandou nenhum pedido pelo site\./)).toBeVisible();
+
+  // Enviar: o WhatsApp abre na hora, e a cópia é gravada em segundo plano, com os valores calculados no servidor.
+  await montarPedidoDosCintos(page);
+  await page.getByRole('main').getByLabel('Observações (opcional)').fill('entregar na terça');
+  const gravacao = page.waitForResponse((r) => new URL(r.url()).pathname === '/api/cliente/pedidos');
+  await page.getByRole('main').getByRole('button', { name: 'Enviar pelo WhatsApp' }).click();
+  await expect.poll(async () => (await linksAbertos(page)).length).toBe(1);
+  const resposta = await gravacao;
+  const corpo = await resposta.text();
+  expect(resposta.status()).toBe(200);
+  expect(corpo).not.toMatch(/lojista|atacado|categoria/i);
+  const { numero } = JSON.parse(corpo) as { numero: number };
+  // O navegador lembra do envio só para o reenvio não duplicar: produtos e quantidades, nunca preço.
+  await expect.poll(() => page.evaluate(() => localStorage.getItem('pc-envios-v1'))).toContain('"gravado"');
+  expect(await page.evaluate(() => localStorage.getItem('pc-envios-v1'))).not.toMatch(/R\$|preco|valor|total|centavos|categoria|lojista|atacado|entregar/i);
+  await page.getByRole('dialog', { name: 'Conseguiu enviar?' }).getByRole('button', { name: 'Sim, limpar pedido' }).click();
+  await expect(page.getByText('Seu pedido está vazio.')).toBeVisible();
+  // Pedido limpo: o que já foi gravado não precisa mais ficar lembrado.
+  await expect.poll(() => page.evaluate(() => localStorage.getItem('pc-envios-v1'))).toBeNull();
+
+  // Seus pedidos: a lista e a cópia, como foram enviadas.
+  await page.goto('/conta');
+  const secao = page.getByRole('region', { name: 'Seus pedidos' });
+  await expect(secao.getByRole('button', { name: new RegExp(`^Pedido nº ${numero}`) })).toContainText('9 un. · R$ 819,00');
+  await semViolacoesGraves(page);
+  await secao.getByRole('button', { name: new RegExp(`^Pedido nº ${numero}`) }).click();
+  await expect(secao.getByRole('heading', { name: `Pedido nº ${numero}`, level: 3 })).toBeFocused();
+  await expect(secao).toContainText('6 × R$ 89,00 = R$ 534,00');
+  await expect(secao).toContainText('3 × R$ 95,00 = R$ 285,00');
+  await expect(secao).toContainText('Total: 9 un. · R$ 819,00');
+  await expect(secao).toContainText('Obs.: entregar na terça');
+  await expect(secao).toContainText('Os valores são os do dia do envio.');
+  expect(await secao.innerText()).not.toMatch(/lojista|atacado|categoria/i);
+  await semViolacoesGraves(page);
+
+  // No celular, a lista e a cópia cabem na tela.
+  for (const largura of [390, 320]) {
+    await page.setViewportSize({ width: largura, height: 800 });
+    expect(await larguraDoDocumento(page), `a cópia em ${largura} px`).toBeLessThanOrEqual(largura);
+    await secao.getByRole('button', { name: '← Voltar para os pedidos' }).click();
+    expect(await larguraDoDocumento(page), `a lista em ${largura} px`).toBeLessThanOrEqual(largura);
+    await secao.getByRole('button', { name: new RegExp(`^Pedido nº ${numero}`) }).click();
+  }
+  await page.setViewportSize({ width: 1280, height: 800 });
+
+  // Repetir com o pedido vazio coloca tudo no pedido, com os preços de hoje.
+  await secao.getByRole('button', { name: 'Repetir este pedido' }).click();
+  await expect(secao.getByRole('status')).toContainText(`O pedido nº ${numero} foi colocado no seu pedido, com os preços de hoje.`);
+  await secao.getByRole('link', { name: 'Ver o pedido →' }).click();
+  await expect(page).toHaveURL(/\/pedido$/);
+  await expect(page.getByRole('main')).toContainText('2 produtos · 9 un.');
+  await expect(page.getByRole('main')).toContainText('Total: R$ 819,00');
+
+  // Com o pedido cheio, Repetir pergunta antes de substituir.
+  await page.goto('/conta');
+  await secao.getByRole('button', { name: new RegExp(`^Pedido nº ${numero}`) }).click();
+  await secao.getByRole('button', { name: 'Repetir este pedido' }).click();
+  const dialogo = page.getByRole('dialog', { name: 'Substituir o seu pedido atual?' });
+  await expect(dialogo).toContainText('O pedido que você está montando tem 2 produtos.');
+  await dialogo.getByRole('button', { name: 'Cancelar' }).click();
+  await secao.getByRole('button', { name: 'Repetir este pedido' }).click();
+  await dialogo.getByRole('button', { name: 'Substituir pedido' }).click();
+  await expect(secao.getByRole('status')).toContainText('foi colocado no seu pedido');
+
+  // O painel mostra o último pedido na lista e quantos pedidos o cliente tem na ficha.
+  await entrarNoPainel(page, '/admin/clientes');
+  const cliente = page.getByRole('region', { name: /Clientes cadastrados/ }).getByRole('button', { name: /Loja Histórico Ltda/ });
+  await expect(cliente).toContainText(new RegExp(`Último pedido: nº ${numero} · \\d\\d/\\d\\d/\\d{4}`));
+  await cliente.click();
+  await expect(page.getByText(new RegExp(`^1 pedido; o último, o nº ${numero}, em \\d\\d/\\d\\d/\\d{4}$`))).toBeVisible();
+  await excluirPeloPainel(page, id);
+});
+
+test('se a gravação no histórico falha, o pedido segue para o WhatsApp, fica pendente e entra quando a conexão volta', async ({ page, request }) => {
+  const id = await cadastrarPeloPainel(page, 'Loja Falha Ltda', EMAIL_FALHA, 'lojista');
+  await interceptarSaidas(page);
+  await entrarNoSite(page, request, EMAIL_FALHA);
+  await montarPedidoDosCintos(page);
+
+  await page.route('**/api/cliente/pedidos', (rota) => rota.abort());
+  await page.getByRole('main').getByRole('button', { name: 'Enviar pelo WhatsApp' }).click();
+  await expect.poll(async () => (await linksAbertos(page)).length).toBe(1);
+  await expect.poll(() => page.evaluate(() => localStorage.getItem('pc-envios-v1'))).toContain('"pendente"');
+
+  // Sem conexão ainda: Minha conta avisa e diz que tenta de novo.
+  await page.goto('/conta');
+  await expect(page.getByRole('alert').filter({ hasText: 'não entrou no seu histórico' })).toContainText('Vamos tentar de novo na próxima vez que você abrir esta página.');
+  await expect(page.getByText(/^Você ainda não mandou nenhum pedido pelo site\./)).toBeVisible();
+
+  // A conexão volta: "Tentar agora" grava, e o pedido aparece em Seus pedidos.
+  await page.unroute('**/api/cliente/pedidos');
+  await page.getByRole('button', { name: 'Tentar agora' }).click();
+  await expect(page.getByText(/^O pedido enviado em .* entrou no seu histórico\.$/)).toBeVisible();
+  await expect(page.getByRole('region', { name: 'Seus pedidos' }).getByRole('button', { name: /^Pedido nº/ })).toContainText('9 un. · R$ 819,00');
+  expect(await page.evaluate(() => localStorage.getItem('pc-envios-v1'))).toContain('"gravado"');
+  await excluirPeloPainel(page, id);
+});
````

````diff
diff --git a/e2e/area-do-cliente.spec.ts b/e2e/area-do-cliente.spec.ts
index 0e4d1b4..44f69ce 100644
--- a/e2e/area-do-cliente.spec.ts
+++ b/e2e/area-do-cliente.spec.ts
@@ -1,5 +1,6 @@
 import AxeBuilder from '@axe-core/playwright';
 import { expect, test, type Page } from '@playwright/test';
+import { interceptarSaidas, linksAbertos, semearPedido } from './apoio-pedido';
 
 // O site estático com a área do cliente ligada (a chave de teste do Turnstile no build de teste), sem API: o que o visitante vê.
 
@@ -74,6 +75,25 @@ for (const caminho of ['/entrar', '/cadastro', '/privacidade']) {
   });
 }
 
+test('quem não entrou manda o pedido pelo WhatsApp sem nenhuma chamada à API e sem guardar envio no navegador', async ({ page }) => {
+  await interceptarSaidas(page);
+  await semearPedido(page, [{ produtoId: 'cinto-para-carpinteiro-couro-cromo', nome: 'Cinto para Carpinteiro em Couro Cromo', quantidades: { couro: 6 } }]);
+  const chamadas: string[] = [];
+  page.on('request', (r) => {
+    if (new URL(r.url()).pathname.startsWith('/api/')) chamadas.push(r.url());
+  });
+  await page.goto('/pedido');
+  await page.getByRole('textbox', { name: 'Nome da loja ou razão social' }).fill('Pet Shop Exemplo Ltda');
+  await page.getByRole('textbox', { name: 'Cidade' }).fill('Chapecó');
+  await page.getByRole('combobox', { name: 'UF' }).selectOption('SC');
+  await page.getByRole('textbox', { name: 'Contato' }).fill('Maria');
+  await page.getByRole('button', { name: 'Enviar pelo WhatsApp' }).click();
+  await expect.poll(async () => (await linksAbertos(page)).length).toBe(1);
+  await expect(page.getByRole('dialog', { name: 'Conseguiu enviar?' })).toBeVisible();
+  expect(chamadas).toEqual([]);
+  expect(await page.evaluate(() => localStorage.getItem('pc-envios-v1'))).toBeNull();
+});
+
 test('o rodapé leva à Política de Privacidade', async ({ page }) => {
   await page.goto('/');
   await page.getByRole('contentinfo').getByRole('link', { name: 'Política de privacidade' }).click();
````

- [ ] **Passo 2: gere o site de teste e rode**

```bash
npx tsc --noEmit
npm run build:teste
npx playwright test e2e/painel/area-do-cliente.spec.ts --project=painel --workers=4
npx playwright test e2e/area-do-cliente.spec.ts --project=desktop --project=celular --workers=4
```

Esperado: `tsc` sem saída; o build termina em `Índices prontos: catalogo.json com 12 produtos e 3 PDFs, e versao.json.`; `9 passed` no arquivo do painel (eram 7) e `20 passed` no do site (eram 18; 10 testes em cada um dos projetos `desktop` e `celular`). Se um teste falhar por tempo, rode o arquivo dele de novo, sozinho.

- [ ] **Passo 3: o e2e inteiro**

```bash
npx playwright test --workers=4
```

Esperado: `171 passed` e `43 skipped` (antes desta fase: 167 e 43).

- [ ] **Passo 4: commit**

```bash
git add -A
git commit -m "test: ponta a ponta do histórico (enviar, Seus pedidos, Repetir, o painel, a gravação que falha) e do visitante anônimo"
```

---
### Task 9: a Política, a 17ª conferência e a documentação

O que o site guarda agora tem de estar dito, e o que sobe tem de ser conferido:
- **A Política de Privacidade** diz que o site guarda uma cópia de cada pedido enviado (produtos, quantidades, valores do dia, observações e data), para o histórico e para repetir; que tudo isso some com a conta; e o que o navegador lembra de um envio que não entrou (produtos e quantidades, sem valores, por até um dia; sair apaga). A data da Política passa a ser a de hoje, no formato `dd/mm/aaaa`: o protótipo usou `03/11/2026`, e o teste só confere que a data na tela é a da constante.
- **A 17ª conferência do `npm run conferir`**, "Histórico de pedidos só para quem entrou": `GET /api/cliente/historico`, `GET /api/cliente/pedido?numero=1` e `POST /api/cliente/pedidos` (com o Origin do próprio site e corpo `{}`) respondem 401 `nao-autenticado` e `no-store` sem a sessão do cliente, com a área ligada ou não. Um 404 ou um HTML quer dizer que a Function não subiu.
- **A contagem de conferências** (`documentos.test.ts` confere os números citados nos documentos) vai de 16 para 17 em `README.md` e `docs/operacao.md`; isso entra aqui, junto da conferência nova, para a suíte não ficar vermelha no meio.
- **`docs/operacao.md`** ganha a seção 11.6, "Conferir o histórico de pedidos", com o passo a passo da conferência com o cliente de teste (inclusive a de um pedido que não entrou). **`docs/guia-do-painel.md`** explica o "Último pedido", a linha "Pedidos" da ficha e que excluir apaga os pedidos.

**Arquivos:**
- Modificar: `scripts/conferir/conferir.ts`, `src/componentes/clientes/PoliticaDePrivacidade.tsx`, `README.md`, `docs/operacao.md`, `docs/guia-do-painel.md`
- Testes: modificar `scripts/conferir/conferir.test.ts`, `src/componentes/clientes/PoliticaDePrivacidade.test.tsx`

**Interfaces:**
- Consome: as rotas das Tasks 2 e 3; `cache()` e `pedir()` do `conferir.ts`.
- Produz: a conferência "Histórico de pedidos só para quem entrou" e a seção 11.6 de `docs/operacao.md`.

- [ ] **Passo 1: escreva os testes**

````diff
diff --git a/scripts/conferir/conferir.test.ts b/scripts/conferir/conferir.test.ts
index 23b861d..b937302 100644
--- a/scripts/conferir/conferir.test.ts
+++ b/scripts/conferir/conferir.test.ts
@@ -29,6 +29,9 @@ function siteCerto(): Record<string, Resposta> {
     'GET /api/estado': { status: 401, cabecalhos: { ...JSON_, 'cache-control': 'no-store' }, corpo: JSON.stringify({ erro: 'nao-autenticado', mensagem: 'Entre com a senha para continuar.' }) },
     'GET /api/cliente/conta': { status: 401, cabecalhos: { ...JSON_, 'cache-control': 'no-store' }, corpo: JSON.stringify({ erro: 'nao-autenticado', mensagem: 'Entre com o seu e-mail para continuar.' }) },
     'GET /api/cliente/precos': { status: 401, cabecalhos: { ...JSON_, 'cache-control': 'no-store' }, corpo: JSON.stringify({ erro: 'nao-autenticado', mensagem: 'Entre com o seu e-mail para continuar.' }) },
+    'GET /api/cliente/historico': { status: 401, cabecalhos: { ...JSON_, 'cache-control': 'no-store' }, corpo: JSON.stringify({ erro: 'nao-autenticado', mensagem: 'Entre com o seu e-mail para continuar.' }) },
+    'GET /api/cliente/pedido?numero=1': { status: 401, cabecalhos: { ...JSON_, 'cache-control': 'no-store' }, corpo: JSON.stringify({ erro: 'nao-autenticado', mensagem: 'Entre com o seu e-mail para continuar.' }) },
+    'POST /api/cliente/pedidos': { status: 401, cabecalhos: { ...JSON_, 'cache-control': 'no-store' }, corpo: JSON.stringify({ erro: 'nao-autenticado', mensagem: 'Entre com o seu e-mail para continuar.' }) },
     'GET /api/clientes/lista': { status: 401, cabecalhos: { ...JSON_, 'cache-control': 'no-store' }, corpo: JSON.stringify({ erro: 'nao-autenticado', mensagem: 'Entre com a senha para continuar.' }) },
     'POST /api/login': { status: 403, cabecalhos: JSON_, corpo: JSON.stringify({ erro: 'origem-invalida', mensagem: 'Requisição de outra origem.' }) },
   };
@@ -74,6 +77,7 @@ describe('conferirSite', () => {
       'API da tela Clientes',
       'API da área do cliente',
       'Preços só para quem entrou',
+      'Histórico de pedidos só para quem entrou',
       'Variáveis do painel na Cloudflare',
     ]);
     expect(lista.find((c) => c.item === 'API da tela Clientes')?.detalhe).toBe('a lista dos clientes só abre com a sessão do painel (401 sem ela)');
@@ -106,6 +110,25 @@ describe('conferirSite', () => {
     expect((await conferir()).find((c) => c.item === 'Preços só para quem entrou')?.detalhe).toBe('os preços só saem com a sessão do cliente (401 sem ela, sem cache)');
   });
 
+  it('o histórico de pedidos: as três rotas respondem 401 sem sessão e sem cache; uma que abre, que tem cache ou que não subiu falha dizendo qual', async () => {
+    expect((await conferir()).find((c) => c.item === 'Histórico de pedidos só para quem entrou')?.detalhe).toBe(
+      'o histórico e a gravação de pedidos só abrem com a sessão do cliente (401 sem ela, sem cache)',
+    );
+    const aberta = await conferir((site) => {
+      site['GET /api/cliente/historico'] = { status: 200, cabecalhos: { ...JSON_, 'cache-control': 'no-store' }, corpo: '{"pedidos":[]}' };
+    });
+    expect(falhas(aberta)).toEqual(['Histórico de pedidos só para quem entrou: /api/cliente/historico respondeu 200 (sem código), esperado 401 nao-autenticado']);
+    const comCache = await conferir((site) => {
+      site['GET /api/cliente/pedido?numero=1'] = { status: 401, cabecalhos: JSON_, corpo: JSON.stringify({ erro: 'nao-autenticado', mensagem: 'x' }) };
+    });
+    expect(falhas(comCache)).toHaveLength(1);
+    expect(falhas(comCache)[0]).toMatch(/^Histórico de pedidos só para quem entrou: \/api\/cliente\/pedido\?numero=1: Cache-Control /);
+    const semFuncao = await conferir((site) => {
+      delete site['POST /api/cliente/pedidos'];
+    });
+    expect(falhas(semFuncao)[0]).toMatch(/^Histórico de pedidos só para quem entrou: \/api\/cliente\/pedidos respondeu 404 sem JSON: a rota não está no ar/);
+  });
+
   it('a área do cliente sem o banco ligado ainda conta como no ar (as Functions respondem dizendo o que falta)', async () => {
     const lista = await conferir((site) => {
       site['GET /api/cliente/conta'] = { status: 500, cabecalhos: { ...JSON_, 'cache-control': 'no-store' }, corpo: JSON.stringify({ erro: 'configuracao', mensagem: 'Falta configurar na Cloudflare: DB.' }) };
````

````diff
diff --git a/src/componentes/clientes/PoliticaDePrivacidade.test.tsx b/src/componentes/clientes/PoliticaDePrivacidade.test.tsx
index 1015251..b50a4bf 100644
--- a/src/componentes/clientes/PoliticaDePrivacidade.test.tsx
+++ b/src/componentes/clientes/PoliticaDePrivacidade.test.tsx
@@ -35,6 +35,18 @@ describe('PoliticaDePrivacidade', () => {
       'Autoridade Nacional de Proteção de Dados (ANPD)',
     ])
       expect(texto, trecho).toContain(trecho);
+  });
+
+  it('diz que o site guarda uma cópia de cada pedido enviado, para o histórico, que ela é apagada com a conta, e o que o navegador lembra do envio', () => {
+    const { container } = render(<PoliticaDePrivacidade loja={LOJA} />);
+    const texto = container.textContent ?? '';
+    for (const trecho of [
+      'guardamos uma cópia dele para o seu histórico: os produtos, as quantidades, os valores do dia, as observações que você escreveu e a data do envio',
+      'guardar o histórico dos seus pedidos, que você pode repetir',
+      'tudo é apagado na hora, inclusive o histórico de pedidos',
+      'os produtos e as quantidades dele, sem valores, por até um dia',
+    ])
+      expect(texto, trecho).toContain(trecho);
     expect(screen.getAllByRole('heading', { level: 2 }).map((h) => h.textContent)).toEqual([
       'Quem cuida dos seus dados',
       'Quando esta política vale',
````

- [ ] **Passo 2: rode e veja falhar**

```bash
npx vitest run scripts/conferir/conferir.test.ts src/componentes/clientes/PoliticaDePrivacidade.test.tsx scripts/documentos.test.ts
```

Esperado: `Test Files  2 failed (2)` e `Tests  3 failed | 32 passed (35)` (`documentos.test.ts` passa agora e só ficaria vermelho se a conferência subisse sem os documentos).

- [ ] **Passo 3: implemente**

A conferência e o texto da Política:

````diff
diff --git a/scripts/conferir/conferir.ts b/scripts/conferir/conferir.ts
index 107ab21..c15f108 100644
--- a/scripts/conferir/conferir.ts
+++ b/scripts/conferir/conferir.ts
@@ -182,6 +182,27 @@ const CONFERENCIAS: [string, Conferir][] = [
       return erros.length > 0 ? erros : 'os preços só saem com a sessão do cliente (401 sem ela, sem cache)';
     },
   ],
+  [
+    'Histórico de pedidos só para quem entrou',
+    async ({ base, pedir }) => {
+      // As três rotas da fase 8c: sem a sessão do cliente, nenhum pedido abre e nenhum é gravado, com a área ligada ou não. Um 404 ou um
+      // HTML aqui quer dizer que a Function não subiu. O POST leva o Origin do próprio site e um corpo vazio: sem sessão, é 401.
+      const rotas: [string, RequestInit][] = [
+        ['/api/cliente/historico', {}],
+        ['/api/cliente/pedido?numero=1', {}],
+        ['/api/cliente/pedidos', { method: 'POST', headers: { 'content-type': 'application/json', origin: base }, body: '{}' }],
+      ];
+      const erros: string[] = [];
+      for (const [caminho, init] of rotas) {
+        const r = await pedir(caminho, init);
+        const corpo = (await r.json().catch(() => null)) as { erro?: string } | null;
+        if (!corpo) erros.push(`${caminho} respondeu ${r.status} sem JSON: a rota não está no ar (confira a pasta functions/api/cliente/)`);
+        else if (r.status !== 401 || corpo.erro !== 'nao-autenticado') erros.push(`${caminho} respondeu ${r.status} (${corpo.erro ?? 'sem código'}), esperado 401 nao-autenticado`);
+        else erros.push(...cache(r, 'no-store').map((e) => `${caminho}: ${e}`));
+      }
+      return erros.length > 0 ? erros : 'o histórico e a gravação de pedidos só abrem com a sessão do cliente (401 sem ela, sem cache)';
+    },
+  ],
   [
     'Variáveis do painel na Cloudflare',
     async ({ pedir }) => {
````

````diff
diff --git a/src/componentes/clientes/PoliticaDePrivacidade.tsx b/src/componentes/clientes/PoliticaDePrivacidade.tsx
index 70a6bf8..e16fc75 100644
--- a/src/componentes/clientes/PoliticaDePrivacidade.tsx
+++ b/src/componentes/clientes/PoliticaDePrivacidade.tsx
@@ -3,7 +3,7 @@ import type { Config } from '@/lib/conteudo/esquemas';
 import { formatarCnpj } from '@/lib/pedido/cnpj';
 
 /** A data desta versão da Política: muda junto com o texto (spec da fase 8, §7.9). */
-export const DATA_DA_POLITICA = '25/10/2026';
+export const DATA_DA_POLITICA = '03/11/2026';
 
 function Secao({ titulo, children }: { titulo: string; children: ReactNode }) {
   return (
@@ -50,6 +50,10 @@ export function PoliticaDePrivacidade({ loja }: { loja: Config['loja'] }) {
           Os do cadastro da empresa: razão social, nome fantasia, CNPJ, nome do contato, e-mail e endereço. Não pedimos CPF, telefone nem data
           de nascimento.
         </p>
+        <p>
+          Se você manda um pedido pelo site, guardamos uma cópia dele para o seu histórico: os produtos, as quantidades, os valores do dia,
+          as observações que você escreveu e a data do envio. O pedido em si segue pelo WhatsApp.
+        </p>
         <p>
           Também guardamos a data do pedido de cadastro e de cada entrada no site e, por até um dia, um registro de cada pedido de código
           (o e-mail e o endereço de internet), para impedir abuso.
@@ -59,7 +63,8 @@ export function PoliticaDePrivacidade({ loja }: { loja: Config['loja'] }) {
       <Secao titulo="Para que usamos">
         <p>
           Para analisar o pedido de cadastro, para reconhecer você quando entra (com um código mandado ao seu e-mail), para mostrar os preços
-          combinados com a loja e para preencher os dados da empresa nos pedidos. Não usamos os dados para propaganda.
+          combinados com a loja, para preencher os dados da empresa nos pedidos e para guardar o histórico dos seus pedidos, que você pode
+          repetir. Não usamos os dados para propaganda.
         </p>
         <p>A base legal é a execução de contrato e dos procedimentos que vêm antes dele, a pedido do titular (LGPD, art. 7º, V).</p>
       </Secao>
@@ -77,8 +82,8 @@ export function PoliticaDePrivacidade({ loja }: { loja: Config['loja'] }) {
           meses; vencidos, são apagados.
         </p>
         <p>
-          Quando a conta é excluída, por você em Minha conta ou pela loja, tudo é apagado na hora. As cópias de segurança automáticas do banco
-          de dados ainda guardam os dados por até 7 dias, e depois eles somem.
+          Quando a conta é excluída, por você em Minha conta ou pela loja, tudo é apagado na hora, inclusive o histórico de pedidos. As
+          cópias de segurança automáticas do banco de dados ainda guardam os dados por até 7 dias, e depois eles somem.
         </p>
       </Secao>
 
@@ -87,7 +92,11 @@ export function PoliticaDePrivacidade({ loja }: { loja: Config['loja'] }) {
           O site usa um cookie só, o da entrada, e só depois que você entra. Ele é estritamente necessário: sem ele, o site não sabe que você
           entrou. Não há cookies de propaganda nem de estatística.
         </p>
-        <p>O navegador também guarda o pedido em montagem e, depois de entrar, o nome da empresa, para mostrar no alto da página.</p>
+        <p>
+          O navegador também guarda o pedido em montagem e, depois de entrar, o nome da empresa, para mostrar no alto da página. Quando um
+          pedido enviado demora a entrar no seu histórico, guarda ainda os produtos e as quantidades dele, sem valores, por até um dia, para
+          tentar de novo; sair da conta apaga isso.
+        </p>
       </Secao>
 
       <Secao titulo="Seus direitos">
````

Os documentos (a contagem 17, a seção 11.6, o guia do painel). Se a `data` da Política for outra, a do dia, troque-a em `PoliticaDePrivacidade.tsx`:

````diff
diff --git a/README.md b/README.md
index 5460fc8..067c146 100644
--- a/README.md
+++ b/README.md
@@ -64,7 +64,7 @@ Abra `http://127.0.0.1:4175/admin` e entre com essa senha. `PAINEL_CONTEUDO=scri
 | `npm run servir` | serve `out/` na porta 4173 |
 | `npm run painel:local` | painel e API locais, com GitHub de mentira, na porta 4175 (exige `PAINEL_SENHA`) |
 | `npm run gerar-hash-senha` | gera o `ADMIN_SENHA_HASH` a partir da senha do painel ([Operação](docs/operacao.md#5-trocar-a-senha-do-painel)) |
-| `npm run conferir -- <url>` | confere o site publicado, só lendo (cabeçalhos, páginas, navegação, versão, preços fora do site, PDF, API do painel, da tela Clientes e da área do cliente, e os preços só para quem entrou): 16 conferências |
+| `npm run conferir -- <url>` | confere o site publicado, só lendo (cabeçalhos, páginas, navegação, versão, preços fora do site, PDF, API do painel, da tela Clientes e da área do cliente, e os preços e o histórico de pedidos só para quem entrou): 17 conferências |
 | `npm run guia:capturas` | refaz as imagens do guia do painel (depois de `npm run build:teste`) |
 | `npm run logos` | refaz os logos de `public/marca`, o ícone do site e o `favicon.ico` a partir do PDF do logo (`assets/marca/logo-pacce.pdf`) |
 | `npm run importar` | a importação do protótipo (fase 1; não roda de novo) |
````

````diff
diff --git a/docs/operacao.md b/docs/operacao.md
index de8f290..687f643 100644
--- a/docs/operacao.md
+++ b/docs/operacao.md
@@ -141,9 +141,9 @@ Se o `SITE_URL` não for o endereço real do site, o `npm run conferir` (2.6) ac
 npm run conferir -- https://<projeto>.pages.dev
 ```
 
-Tem de terminar em **"16 de 16 conferências passaram."**
+Tem de terminar em **"17 de 17 conferências passaram."**
 - Se "Variáveis do painel na Cloudflare" falhar, a mensagem diz quais faltam.
-- Se "API (Pages Functions)", "API da tela Clientes", "API da área do cliente" ou "Preços só para quem entrou" falhar com 404, as Functions não foram publicadas: confira se a pasta `functions/` (com as subpastas `functions/api/clientes/` e `functions/api/cliente/`) está no repositório e o log do build.
+- Se "API (Pages Functions)", "API da tela Clientes", "API da área do cliente", "Preços só para quem entrou" ou "Histórico de pedidos só para quem entrou" falhar com 404, as Functions não foram publicadas: confira se a pasta `functions/` (com as subpastas `functions/api/clientes/` e `functions/api/cliente/`) está no repositório e o log do build.
 - Se só "Navegação entre páginas (segmentos do Next)" falhar, o site funciona (cada clique carrega a página inteira, um pouco mais devagar): anote e siga; quem cuida do código vê depois.
 
 ### 2.7 Entrar no painel
@@ -243,7 +243,7 @@ Quando o token vence, o painel não abre: mostra "Não foi possível abrir o pai
    - Se o DNS do domínio estiver na Cloudflare, a Cloudflare cria o registro sozinha.
    - Se estiver em outro lugar, crie no provedor o registro **CNAME** que a Cloudflare mostrar (`catalogo` → `<projeto>.pages.dev`) e espere a verificação (de minutos a horas).
 2. Troque `SITE_URL` (Production e Preview) pelo endereço novo, com `https://`, e use **Retry deployment**: os QR codes e os botões de pedido dos PDFs, o sitemap e as prévias dos links passam a usar o domínio.
-3. `npm run conferir -- https://catalogo.pacce.com.br` tem de dar 16 de 16.
+3. `npm run conferir -- https://catalogo.pacce.com.br` tem de dar 17 de 17.
 4. No painel, entre de novo (a sessão é por endereço).
 5. **Regra contra tentativas em rajada** (só com a zona do domínio na Cloudflare): **Security** → **WAF** → **Rate limiting rules** → **Create rule**:
    - *If incoming requests match:* **URI Path** *equals* `/api/login`;
@@ -315,7 +315,7 @@ O endereço `<projeto>.pages.dev` continua funcionando. Para mandar quem chega p
 
 ## 11. Área do cliente
 
-A área do cliente (fase 8 da spec) entra no ar em partes. Desde a fase 8b2, o site já tem as páginas de entrar, de pedir cadastro e de Minha conta; desde a 8b3, o cliente que entra vê os preços da categoria dele na página do produto, no pedido e na mensagem do WhatsApp. Tudo isso só aparece depois do último passo da seção 11.4. Até lá, o site público continua igual, e nenhum preço sai do servidor.
+A área do cliente (fase 8 da spec) entra no ar em partes. Desde a fase 8b2, o site já tem as páginas de entrar, de pedir cadastro e de Minha conta; desde a 8b3, o cliente que entra vê os preços da categoria dele na página do produto, no pedido e na mensagem do WhatsApp; desde a 8c, o pedido que ele manda pelo WhatsApp fica guardado em "Seus pedidos", em Minha conta, onde ele o repete. Tudo isso só aparece depois do último passo da seção 11.4. Até lá, o site público continua igual, e nenhum preço sai do servidor.
 
 ### 11.1 Banco dos clientes (D1)
 
@@ -383,7 +383,7 @@ A ordem importa: cada passo depende do anterior, e o último é o que faz o "Ent
 4. Bloqueie no painel: Minha conta volta para Entrar. Desbloqueie.
 5. Exclua a conta em Minha conta.
 6. Rode o `npm run conferir`: tudo certo.
-7. Faça a conferência dos preços (seção 11.5).
+7. Faça a conferência dos preços (seção 11.5) e a do histórico de pedidos (seção 11.6).
 
 ### 11.5 Conferir os preços para o cliente
 
@@ -402,10 +402,26 @@ Faça com um e-mail seu e o WhatsApp da loja. **O pedido de teste chega de verda
 6. **Bloqueie** o cliente: o site volta a ser o de quem não entrou, sem nenhum valor. **Desbloqueie**, entre de novo e **exclua** o cliente de teste.
 
 **O que o agente confere por fora,** sem precisar de você:
-- o `npm run conferir`: 16 de 16, inclusive "Preços só para quem entrou" (a rota dos preços responde 401 sem a sessão do cliente);
+- o `npm run conferir`: 17 de 17, inclusive "Preços só para quem entrou" (a rota dos preços responde 401 sem a sessão do cliente) e "Histórico de pedidos só para quem entrou" (as três rotas do histórico respondem 401 sem a sessão);
 - a página anônima não faz nenhuma chamada a `/api`, e nenhum arquivo do site nem o PDF tem preço;
 - o PageSpeed das páginas públicas continua com 90 ou mais em desempenho e acessibilidade.
 
+### 11.6 Conferir o histórico de pedidos
+
+Faça logo depois da seção 11.5, com o mesmo cliente de teste (antes de excluí-lo) e o WhatsApp da loja. **O pedido de teste chega de verdade à loja:** avise quem atende.
+
+1. Entre no site com o cliente de teste. Em **Minha conta**, a seção **Seus pedidos** diz que ainda não há nenhum pedido.
+2. Monte um pedido com dois produtos, escreva uma observação e toque em **Enviar pelo WhatsApp**. O WhatsApp abre na hora, como sempre. Na pergunta "Conseguiu enviar?", toque em **Sim, limpar pedido**.
+3. Abra **Minha conta**: **Seus pedidos** mostra o pedido, com número, data, unidades e total. Toque nele: a cópia mostra cada linha com "quantidade × preço = valor", o subtotal, o total, a observação e "Os valores são os do dia do envio".
+4. Toque em **Repetir este pedido**: as mesmas quantidades voltam para o pedido, e **Ver o pedido →** leva até ele, com os preços de hoje. Com produtos já no pedido, o site pergunta antes de substituir.
+5. No painel, na tela **Clientes**, a linha do cliente de teste mostra **Último pedido: nº … · data**, e a ficha mostra quantos pedidos ele tem.
+6. Se quiser ver o aviso de um pedido que não entrou no histórico: desligue a internet do aparelho, toque em **Enviar pelo WhatsApp** (o WhatsApp abre do mesmo jeito) e ligue a internet de novo. Ao abrir **Minha conta** ou o **Pedido**, o site avisa "Um pedido enviado em … não entrou no seu histórico", tenta de novo sozinho e diz quando entrou.
+7. **Exclua** o cliente de teste pelo painel (ou por **Excluir minha conta**): os pedidos dele somem junto. O número do pedido nunca é usado de novo.
+
+O número do pedido aparece só em **Seus pedidos** e no painel: a mensagem do WhatsApp não leva número nenhum.
+
+**O que o agente confere por fora,** sem precisar de você: o `npm run conferir` com 17 de 17, e que `catalogo.json`, `out/` e os PDFs continuam sem preço.
+
 ## 12. Incidente com dados de clientes
 
 Um incidente é qualquer acesso, perda ou vazamento dos dados dos clientes que não devia ter acontecido. Por exemplo: a senha do painel ou a conta da Cloudflare nas mãos de outra pessoa, ou um e-mail com os dados de um cliente mandado para outro.
````

````diff
diff --git a/docs/guia-do-painel.md b/docs/guia-do-painel.md
index d10f300..b60dc58 100644
--- a/docs/guia-do-painel.md
+++ b/docs/guia-do-painel.md
@@ -192,12 +192,13 @@ Os clientes que vão ver os preços no site ficam na tela **Clientes**. Tudo o q
   - **CNPJ já cadastrado em…** avisa que outro cliente tem o mesmo CNPJ. Pode ser outra pessoa da mesma empresa, com outro e-mail: confira antes de aprovar.
 - **+ Novo cliente:** cadastra quem já compra hoje, sem esperar o pedido. Preencha os dados, escolha a categoria e clique em **Cadastrar cliente**. O cliente já entra aprovado e recebe um e-mail de boas-vindas. No site, ele entra só com o e-mail, sem senha.
 - **Buscar:** acha o cliente pelo nome, pelo e-mail ou pelo CNPJ (com ou sem pontuação).
+- **Último pedido:** cada cliente da lista mostra o número e a data do último pedido que mandou pelo site, ou "Sem pedidos". Não há uma tela de pedidos: o pedido de verdade chega pelo WhatsApp, e o site guarda só uma cópia para o próprio cliente ver em **Seus pedidos**. Na ficha, a linha **Pedidos** diz quantos ele já mandou.
 - **Ficha do cliente:** clique no nome na lista. Dá para corrigir todos os dados, inclusive o e-mail e o CNPJ, e mudar a categoria. O cliente vê só os preços da categoria dele, sem saber que existem outras.
 
 ![A ficha de um cliente, com os dados, a categoria de preço e os botões Bloquear acesso e Excluir cliente](guia-do-painel/19-ficha-do-cliente.png)
 
 - **Bloquear acesso:** o cliente não entra mais no site, e quem estava dentro sai na hora. Os dados ficam guardados, e **Desbloquear acesso** devolve tudo como estava.
-- **Excluir cliente…:** apaga o cadastro na hora, sem como desfazer.
+- **Excluir cliente…:** apaga o cadastro na hora, sem como desfazer. Os pedidos que o cliente mandou pelo site somem junto, e o número deles não volta a ser usado.
 - **Se o e-mail não sair** (limite do dia ou serviço fora do ar), a ação vale do mesmo jeito, e a tela avisa: "O e-mail não foi enviado; avise o cliente pelo WhatsApp."
 - **Mudar a categoria** vale na próxima vez que o cliente abrir o pedido ou recarregar a página. **Bloquear** tira os preços na próxima vez que o cliente abrir o pedido ou recarregar a página (o acesso ao site acaba na hora).
 - **Antes de a área do cliente entrar no ar no site,** os clientes ainda não conseguem entrar. Dá para cadastrar e organizar a lista antes. Os e-mails levam o cliente à página `/entrar`, que só existe no site com a área do cliente: por isso o Resend só se liga depois dela (seção 11.2 da Operação). Enquanto os e-mails não estiverem ligados, a tela também avisa isso.
````

- [ ] **Passo 4: rode e veja passar**

```bash
npx tsc --noEmit
npx vitest run scripts/conferir/conferir.test.ts src/componentes/clientes/PoliticaDePrivacidade.test.tsx scripts/documentos.test.ts
npx vitest run
```

Esperado: `tsc` sem saída; `Test Files  2 passed (2)` e `Tests  35 passed (35)`; na suíte inteira, `Test Files  208 passed (208)` e `Tests  2015 passed (2015)`.

- [ ] **Passo 5: commit**

```bash
git add -A
git commit -m "feat: a Política e a documentação falam do histórico de pedidos, e a 17ª conferência confere que ele só abre com a sessão"
```

---

### Task 10: verificação final, revisão independente e fechamento da fase

A fase só fecha depois de uma revisão independente e do OK do João para o merge.

- [ ] **Passo 1: rode a verificação final**

```bash
npx tsc --noEmit
npx vitest run
npm run build:teste
npx playwright test --workers=4
```

Esperado: `tsc` sem saída; `Test Files  208 passed (208)` e `Tests  2015 passed (2015)`; o build termina em `Índices prontos: catalogo.json com 12 produtos e 3 PDFs, e versao.json.`; `171 passed` e `43 skipped`. Se um teste falhar por tempo, rode o arquivo dele de novo, sozinho.

Confira também que o que não devia mudar não mudou:

```bash
git diff --stat main -- package.json package-lock.json content
```

Esperado: nenhuma linha.

- [ ] **Passo 2: revisão independente**

Peça uma revisão do diff inteiro da branch (`git diff main...HEAD`) a um revisor independente (por exemplo, `superpowers:requesting-code-review` com o modelo mais capaz disponível), pedindo que:
- leia o diff inteiro e a spec (§8, §7.7, §7.9, §9, §8.1);
- procure o que o plano não exercita (casos limite, corridas, o que muda com a área desligada), principalmente o que está em "Foco da revisão", o item 7 em especial;
- reproduza cada achado antes de classificá-lo.

Nas fases anteriores a revisão achou defeitos reais que nenhum teste do plano cobria. Corrija os achados importantes com um teste que falha antes e passa depois. **Corrija também os menores** (o João pede isso desde a 7a): cada um com o seu teste. Rode de novo `tsc`, a suíte e o e2e.

- [ ] **Passo 3: peça o OK do João e feche**

Diga ao João, em português simples, o que mudou, os números da suíte e do e2e, o que a revisão achou e como foi corrigido, e **peça o OK para o merge e o push** (o push publica o site; a área do cliente continua desligada).

Só com o OK:

```bash
git switch main
git merge --ff-only fase-8c-historico-e-repetir-pedido
git push origin main
git branch -d fase-8c-historico-e-repetir-pedido
```

Espere o build no ar (uns 80 segundos) e confira por fora:

```bash
curl -s https://catalogo-3yn.pages.dev/versao.json
NODE_OPTIONS=--use-system-ca npm run conferir -- https://catalogo-3yn.pages.dev
```

Esperado: o `versao.json` com o commit do merge e `17 de 17 conferências passaram.` (a 17ª diz "o histórico e a gravação de pedidos só abrem com a sessão do cliente (401 sem ela, sem cache)"). A página anônima continua sem nenhuma chamada a `/api`, e o site continua igual, sem "Entrar". Um `curl` à rota `GET /api/cliente/historico` sem cookie dá 401.

- [ ] **Passo 4: atualize a memória do projeto**

Registre o estado (8c no ar, área ainda desligada), os números e as lições da fase em `catalogo-8b-estado.md`, e o que falta ligar (o que o João ainda não fez, na ordem da seção 11.4).

---

## Depois do merge: ligar a área do cliente e conferir (com o João)

A área do cliente só aparece para o público quando o João cadastra a chave pública do Turnstile, o último passo. **A ordem importa** (seção 11.4 de `docs/operacao.md`), e o agente guia cada etapa, uma por vez, sem nunca criar conta, banco, chave ou segredo, e sem receber segredo na conversa. O banco D1 já está ligado; a razão social e o CNPJ em Configurações, o `CLIENTE_SEGREDO` e o `TURNSTILE_SECRET` também.

**Faltam, nesta ordem:**

1. **Os preços reais.** Os de hoje, em `content/precos.json`, são de teste: o João lança os de verdade na tela **Preços** (ou pela planilha do Excel) e publica. Sem preço, o cliente vê "sob consulta".
2. **O Resend (seção 11.2), com o DNS de `pacce.com.br`.** O domínio já foi criado no Resend; faltam os três registros na Merkata (a pessoa com acesso ainda não respondeu). Depois de `Verified`, o João cria a chave `catalogo` e cadastra `RESEND_API_KEY` na Cloudflare; o agente nunca a recebe. O agente usa o MCP do Resend só para **ler** (`list-domains`, `get-domain`) e conferir o `Verified`.
3. **Por último, a chave pública `NEXT_PUBLIC_TURNSTILE_SITE_KEY`** (a Site Key que o João já tem anotada), em Produção, tipo *Text*, e **Retry deployment**. Ela vale no build: o site é gerado de novo com o "Entrar" no cabeçalho.
4. **A conferência de ponta a ponta com e-mails reais** (seções 11.4, 11.5 e 11.6): pedir cadastro com um e-mail do João, aprovar como Lojista, entrar, ver os preços, mandar um pedido de teste ao WhatsApp da loja (avisando quem atende), ver o pedido em **Seus pedidos**, repeti-lo, mudar para Atacado, bloquear, desbloquear e excluir. É a primeira vez que `INSERT … RETURNING` e `UPDATE … RETURNING` rodam no D1 de verdade: se o pedido enviado não aparecer em "Seus pedidos", olhe o log das Functions antes de qualquer outra coisa.
5. **Limpar o que foi só para o e-mail:** o MCP do Resend está conectado nesta máquina (escopo local do projeto). Quando terminar, o João roda `claude mcp remove resend` e **apaga no Resend a chave de API que usou para o MCP** (a `mcp-claude`): ela fica em texto puro em `~/.claude.json`. O agente lembra o João disso ao fechar a etapa.

**O que o agente confere por fora em cada etapa:** `npm run conferir` (17 de 17), `versao.json`, a página anônima sem chamada a `/api`, nenhum preço em `out/` nem nos PDFs e, depois da chave pública, o PageSpeed das páginas públicas (90 ou mais em desempenho e acessibilidade, que é o critério da spec).

**O que fica com o João:** os preços reais, o DNS e o Resend, cadastrar a chave pública, fazer o pedido de teste no WhatsApp e remover o MCP e a chave do Resend. Os textos dos e-mails e da Política (agora com o histórico), a revisar com o advogado ou o contador da loja (spec §7.9), seguem pendentes, como a leitura dos textos dos cintos no painel e os testes em aparelho real (celular, pedido e PDF).
