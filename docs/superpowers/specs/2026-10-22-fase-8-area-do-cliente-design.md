# Fase 8: área do cliente, preços e histórico (desenho)

- **Data:** 22/10/2026
- **Origem:** itens 8, 9 e 11 da lista do João (`lista_de_melhorias_V1.md`): "criar login para clientes recorrentes", "incluir preços de cada produto, com categorias de clientes" e "e-mail no cadastro definitivo". O entendimento inicial está na [spec das melhorias V1, §5](2026-10-20-melhorias-v1-design.md). Esta spec substitui a lista "Em aberto" de lá.
- **Ponto de partida:** o catálogo no ar em `https://catalogo-3yn.pages.dev`, `main` em `c019a62`, com a fase 7c. A arquitetura é a do [desenho original](2026-10-01-catalogo-real-acessorios-design.md): site estático no Cloudflare Pages, conteúdo no Git, painel em `/admin` e Pages Functions em `/api/*`.
- **Brainstorming:** 22/10/2026, com esboços mostrados no navegador (não versionados). No fim, o João pediu: "pode tomar as decisões que achar melhor daqui pra frente, quero ter o mínimo possível de intervenção". Por isso, tudo o que está marcado como **decisão do agente** foi decidido pelo agente, e a §12 reúne essas decisões para conferência.
- **Acréscimo de 24/10/2026:** com a 8a no ar, o João pediu "um recurso de importar/exportar uma planilha do excel para atualizar os preços automaticamente". Virou a fase **8a2** (§14).

## 1. Objetivo

Hoje o catálogo não mostra preço nenhum: o lojista monta o pedido, manda pelo WhatsApp e a loja responde com os valores. A fase 8 dá ao **cliente recorrente aprovado** uma área própria. Nela ele:

- vê os **preços da sua categoria** (Lojista ou Atacado);
- tem os **dados da empresa já preenchidos**, em qualquer aparelho;
- vê o **histórico** dos pedidos e consegue **repetir** um pedido.

O catálogo continua público, e quem não entra vê o site exatamente como hoje.

## 2. O que o João decidiu

| Tema | Decisão |
|---|---|
| Categorias | **Duas: Lojista e Atacado.** A loja escolhe uma ao aprovar cada cliente. |
| O que o cliente vê | **Só o preço da sua categoria.** "Ele não precisa saber que existem duas categorias diferentes": nem no site, nem na mensagem, nem nas respostas da API. |
| Preço | **Um preço por tamanho ou variante** (cada valor do eixo principal), mesmo quando os tamanhos dividem uma REF só. Exemplo: a Coleira de Couro Cromo (REF 1656) tem 12 tamanhos, cada um com o seu preço. |
| Sem login | **Nada muda:** o site fica sem preço e **sem aviso** ("não precisa do aviso para quem não está logado"). O único acréscimo é o "Entrar" no cabeçalho. O pedido sem login segue pelo WhatsApp, como hoje. |
| Pedido de quem está logado | **Só pelo WhatsApp** ("por enquanto"), agora com o preço de cada item e o total em reais. O site guarda uma cópia para o histórico do cliente. Não há tela de pedidos no painel. |
| Entrar | **Código de 6 números por e-mail**, sem senha. O código vale **30 minutos**, e o aparelho fica conectado por **6 meses**. |
| Cadastro definitivo | Razão social, **nome fantasia**, CNPJ, contato, **e-mail** e **endereço**. |
| Aprovação | A loja aprova no painel escolhendo a categoria, e um e-mail avisa o cliente. A loja também **cadastra direto no painel** quem já compra hoje, e o cliente só entra com o e-mail. |
| Preços no painel | **Uma tela "Preços" única**, com todos os produtos. Ela tem **"Reajustar preços" só por percentual**, aplicado a todos os itens de uma vez. O reajuste por valor em reais foi recusado, porque os preços variam muito entre si. |
| LGPD | O agente propôs, e o João concordou ("de acordo"), com o conteúdo da §7.9. Excluir a conta **apaga tudo**, inclusive o histórico. |
| E-mail | O serviço grátis exige registros no DNS de `pacce.com.br`. O João consegue mexer no DNS, "mas não agora". |
| Divisão | **8a, 8b e 8c**, nessa ordem, cada uma no ar antes da próxima (§5). Em 24/10/2026 entrou a **8a2**, antes da 8b. |
| Planilha do Excel | **Exportar e importar os preços por uma planilha do Excel**, para atualizar todos de uma vez (pedido de 24/10/2026, com a 8a no ar; §14). |
| Custo | **R$ 0 por mês** continua obrigatório. |

## 3. Metas, fora do escopo e anti-metas

**Metas**

1. Um cliente aprovado entra pelo e-mail e vê, na página do produto e no pedido, o preço unitário de cada tamanho ou variante e os totais em reais.
2. A loja mantém cerca de 150 preços (75 itens × 2 categorias, no catálogo de hoje) numa tela só, e faz o reajuste anual com uma ação, conferindo antes de publicar.
3. A loja aprova, recusa, bloqueia e exclui clientes pelo painel, e cadastra os clientes atuais sem esperar que eles peçam.
4. O cliente vê os pedidos que já fez e repete um deles com um toque.
5. O site anônimo continua igual e com a mesma velocidade (PageSpeed no celular ≥ 90 em desempenho e acessibilidade).

**Fora do escopo (de propósito)**

- Tela de pedidos no painel, status de pedido, pedido enviado direto para a loja sem WhatsApp.
- Preço no PDF (para ninguém), nos cartões das listas, na busca ou no compartilhamento.
- Pedido mínimo, condição de pagamento, impostos, frete, estoque, pagamento online.
- Login com senha, pelo WhatsApp ou por Google. Várias pessoas na mesma conta (é um e-mail por conta).
- Criar, renomear ou apagar categorias pelo painel: as duas são fixas.
- Preço por cor.
- Pedido em andamento sincronizado entre aparelhos: o pedido em montagem continua no navegador, como hoje.
- Reajuste por valor em reais, ou reajuste só de uma linha ou de um produto.
- Busca automática de endereço pelo CEP.

**Anti-metas (falhas mesmo que "funcione")**

- Qualquer preço alcançável sem login: no HTML, no `catalogo.json`, em outro arquivo de `out/`, no PDF, no cache do navegador de um visitante anônimo ou num link de prévia (`<número>.catalogo-3yn.pages.dev`).
- O cliente descobrir que existem categorias. A resposta da API traz só números, sem o nome nem o id da categoria.
- Custo mensal acima de R$ 0.
- O visitante anônimo pagar pela área do cliente: nenhuma chamada nova à API, nenhum script novo pesado e nenhuma queda no PageSpeed.
- O envio pelo WhatsApp travar porque o login, o histórico ou o e-mail falharam.

## 4. Restrições

- **Planos grátis:**
  - **Pages Functions:** 10 ms de CPU por requisição e 100.000 requisições por dia.
  - **Workers KV:** 1.000 gravações por dia, já usado pelo login do painel. A área do cliente **não** usa o KV.
  - **D1 (banco SQL da Cloudflare):** 5 GB, 5 milhões de linhas lidas e 100.000 gravadas por dia. Os limites devem ser conferidos na documentação ao criar o banco.
  - **Resend:** 3.000 e-mails por mês e no máximo **100 por dia**. Os termos de uso comercial do plano grátis devem ser conferidos ao criar a conta.
- **O envio de e-mail da Cloudflare não serve:** mandar para qualquer endereço exige o Workers Paid (US$ 5 por mês). Conferido em 22/10/2026 na [página de preços](https://developers.cloudflare.com/email-service/platform/pricing/).
- **DNS:** o e-mail sai de um endereço `@pacce.com.br`, verificado no Resend com registros no DNS desse domínio. Isso fica para quando o João puder, e por isso a 8b só vai ao ar depois disso (§5).
- **Site estático:** as páginas não sabem quem é o visitante. Tudo o que depende do cliente vem de uma chamada à API feita pelo navegador.
- **Regras do agente** (memória do projeto): o agente nunca cria conta, token, segredo, banco ou widget, e nunca recebe senha, chave ou código. O João cria tudo com um passo a passo e cola os valores direto na Cloudflare. O `content/` é do painel: o agente não edita à mão.
- **CLI:** o `CLAUDE.md` manda usar a CLI `cf` (não há configuração do Wrangler no projeto). Ela não está instalada, e o João a roda com `!` quando for preciso. Sempre que der, prefira um caminho pelo painel da Cloudflare.

## 5. Divisão em fases

| Fase | O que entra | Depende de | O cliente vê |
|---|---|---|---|
| **8a · Preços no painel** | O arquivo de preços, a tela "Preços", "Reajustar preços", colar do Excel e a validação no build | Nada novo | Nada (o site não muda) |
| **8a2 · Preços pelo Excel** | Baixar a planilha de preços e importá-la de volta, com um resumo antes de aplicar (§14) | Nada novo | Nada (o site não muda) |
| **8b1 · Clientes no painel** | Banco D1 (o esquema se aplica sozinho), e-mails pelo Resend e a tela "Clientes" no painel: aprovar, recusar, cadastrar, editar, bloquear e excluir (§7.12) | Banco D1, criado pelo João com guia (não depende do DNS). O Resend pode vir depois | Nada (o site não muda) |
| **8b2 · Entrar e cadastro** | Verificação contra robôs, pedir cadastro, entrar com código, sessão, "Minha conta" (dados), Política de Privacidade e "Entrar" no cabeçalho | 8b1 no ar | Nada até a área ser ligada (§7.12) |
| **8b3 · Preços para o cliente** | Preços no site e no pedido, mensagem do WhatsApp com valores e a conferência com e-mails reais (§7.11) | 8b2 no ar, DNS do `pacce.com.br`, conta no Resend, widget do Turnstile e segredo novo, todos criados pelo João com guia | Preços, dados preenchidos, conta |
| **8c · Histórico** | Número do pedido, cópia guardada ao enviar, lista e detalhe em "Minha conta", "Repetir pedido" e "Último pedido" no painel | 8b3 no ar | Histórico e repetir |

- **Onde cada fase está (03/11/2026):** 8a, 8a2, 8b1, 8b2, 8b3, 8c e 8d estão **no ar**, com a área do cliente **desligada** (`main` em `286502b`, `npm run conferir` 17 de 17). Falta ligá-la, o que depende do João (preços reais, DNS do `pacce.com.br` e Resend, chave pública do Turnstile por último e as conferências das seções 11.5 e 11.6 de `docs/operacao.md`).
- **8d · Aviso de preço e capturas do guia (03/11/2026, no ar):** uma fase pequena, fora da divisão acima, que não muda a área do cliente. O painel avisa quando o Atacado de um tamanho fica maior que o Lojista (na tela Preços e no diálogo Publicar; é só um aviso, nunca bloqueia, porque pode ser de propósito), e as capturas do guia passam a mostrar o "Último pedido" dos clientes. As decisões estão no plano, `docs/superpowers/plans/2026-11-03-fase-8d-aviso-de-preco-e-capturas.md`. Depois da revisão independente, cinco detalhes mudaram (cada um com teste), e onde há diferença vale isto: (1) o aviso do diálogo só aparece quando `precos.json` de fato vai na publicação (um preço digitado num produto novo e excluído depois não avisa); (2) o produto inativo aparece como "(inativo)" na frase; (3) a nota da linha é ligada aos dois campos por `aria-describedby`, para o leitor de tela dizê-la; (4) a rota de teste `/__teste/pedido-do-cliente` responde 400 para corpo ruim, cliente inexistente ou data fora do que um `Date` aceita; (5) a legenda da captura da lista de clientes não promete o "Último pedido" em todos. Preços iguais, Atacado menor e tamanho sem um dos preços continuam sem avisar.
- Um plano por fase, escrito só quando a anterior estiver no ar, como nas fases 7a a 7c.
- A 8a deixa a loja digitar os preços enquanto o DNS não fica pronto.
- A 8a2 entrou depois, em 24/10/2026, com a 8a no ar. Ela também não depende do DNS, então vem antes da 8b.
- A 8b pode ser construída e testada inteira sem DNS, com o e-mail de mentira dos testes. Ela só vai ao ar depois que o domínio estiver verificado no Resend.
- Em 24/10/2026, ao planejar, a 8b foi dividida em **8b1, 8b2 e 8b3** (decisão do agente, §7.12). Cada parte entra na `main` sem mudar o site público; os clientes só passam a ver alguma coisa quando a 8b3 for ligada.

## 6. Fase 8a: preços no painel

### 6.1 Onde e como os preços ficam guardados

- **Um arquivo só, `content/precos.json`** (decisão do agente), no repositório privado, gravado pelo painel como o resto do conteúdo. Separado dos produtos de propósito: o build do site **nunca** lê esse arquivo, então nenhuma página, índice ou PDF tem como vazar preço.
- **Categorias fixas:** `lojista` ("Lojista") e `atacado` ("Atacado"). Os nomes só aparecem no painel.
- **Valores em centavos inteiros** (`780` = R$ 7,80). Item ausente quer dizer **sem preço**.
- **Chave do item** (decisão do agente):
  - **Produto com eixo principal de texto** (tamanho, cinta…): o par id do produto + id do valor do eixo principal, por exemplo `coleira-dupla-de-polipropileno` → `n-02`.
  - **Produto sem eixo, ou com eixo principal de cor:** um preço só para o produto, com uma chave reservada (por exemplo `_`). A cor nunca muda o preço.
  - **"Sortidas":** usam o preço do item da linha.
- **Formato sugerido** (os detalhes ficam com o construtor):

  ```json
  {
    "precos": {
      "coleira-dupla-de-polipropileno": { "n-02": { "lojista": 780, "atacado": 690 } },
      "cinto-para-eletricista-em-couro-cromo": { "_": { "lojista": 8900 } }
    }
  }
  ```

- **Integridade com os produtos:**
  - Ao excluir um produto ou um valor do eixo, o painel tira os preços dele na mesma publicação.
  - Item novo começa sem preço.
  - O editor de grade nunca troca o id de um valor existente (conferido em `src/lib/painel/grade-editor.ts`), então a chave do preço não se perde quando o rótulo muda.
  - O build falha se `precos.json` tiver chave de produto ou valor que não existe, categoria desconhecida ou valor que não seja inteiro positivo. Os preços faltando não fazem o build falhar.

### 6.2 Tela "Preços"

- **Item novo na navegação do painel:** "Preços", logo depois de "Produtos".
- **Lista:** todos os produtos na ordem do catálogo (linha, depois a ordem do produto), agrupados pelo nome. Os inativos ficam no fim, marcados "inativo".
- **Uma linha por item:**
  - o rótulo do valor e a medida;
  - a REF, que é a do valor ou, se ele não tiver, a geral do produto;
  - um campo para Lojista e outro para Atacado.
- **Campos:** aceitam `7,80`, `7.80`, `7`, `R$ 7,80` e `1.234,56`. Campo vazio quer dizer sem preço. Um valor que não se lê fica com erro em vermelho e não é guardado: o preço continua o de antes (decidido no plano, §6.8).
- **Busca** por nome do produto ou REF.
- **Filtro "Só sem preço (N)"**, com o contador de itens sem preço em alguma categoria.
- **Funciona no celular**, como o resto do painel (390 px sem rolagem lateral).

### 6.3 Reajustar preços

- **Botão "Reajustar preços…"** na tela, que abre uma janela com:
  - **"Aplicar em":** Lojista e Atacado, marcáveis. As duas vêm marcadas (decisão do agente).
  - **Percentual:** aceita decimal e negativo (`8`, `7,5`, `-5`).
  - **Exemplo ao vivo:** o primeiro item com preço, mostrado "antes → depois".
- **Vale para todos os itens com preço** nas categorias marcadas. Item sem preço continua sem preço.
- **Arredondamento** para o centavo, metade para cima, calculado em centavos inteiros. Um resultado abaixo de R$ 0,01 vira R$ 0,01.
- **O reajuste muda só o rascunho:**
  - os preços mudados ficam realçados, com o valor anterior riscado embaixo, até a publicação;
  - um aviso no alto diz o que foi aplicado e quantos preços mudaram;
  - dá para descartar antes de publicar e desfazer depois pelo Histórico.
- **Sem limite de reajustes seguidos:** dois reajustes se acumulam sobre o rascunho, e o valor riscado mostra sempre o publicado.

### 6.4 Colar do Excel

- **Colar várias linhas num campo de preço** (por exemplo, uma coluna copiada do Excel) preenche aquele campo e os de baixo, na mesma coluna e na ordem da lista que está na tela, já filtrada se houver busca. Linhas vazias limpam o campo correspondente.
- **Proteções:**
  - Um valor que não se lê interrompe a colagem, e nada muda.
  - Se a colagem passar do fim da lista, o painel avisa quantas linhas sobraram.

### 6.5 Rascunho, publicação e histórico

- **Rascunho:** os preços entram no mesmo rascunho do painel (IndexedDB) e vão no mesmo commit "Painel: …" ao publicar. Como são um arquivo só, todos os preços mudados contam como **uma** alteração ("Preços") nas "N alterações não publicadas".
- **Histórico:** o Histórico, o "Desfazer a última publicação" e o "Restaurar" valem para os preços, porque eles estão dentro de `content/`.
- **Aviso, não bloqueio:** a tela diz "N itens estão sem preço em alguma categoria" e tem o filtro "Só sem preço". Para o cliente, o item sem preço só aparece como "sob consulta" depois da 8b.
- **O painel de hoje não conhece um quinto arquivo global.** A 8a tem que ensinar três lugares:
  - **`montarConteudo`**, em `src/lib/api/estado.ts`: hoje devolve só config, linhas, categorias, cores e produtos, e falha se um deles faltar. Ele passa a devolver também os preços, e trata o arquivo ausente como "sem preços".
  - **`caminhoPermitido`**, em `src/lib/api/caminhos.ts`: hoje recusa `content/precos.json` ao publicar, e passa a aceitar.
  - **O rascunho**, em `src/lib/painel/rascunho.ts`: as `CHAVES_GLOBAIS` são fixas, e ele ganha um lugar para os preços.
  - Junto vão o GitHub de mentira e o painel local, que precisam aceitar o arquivo.
  - O `/api/estado` só responde para quem tem a sessão do painel, então nada muda na proteção.

### 6.6 Garantia de que nada vaza (já na 8a)

- **Teste de guarda:** nenhum código do site, dos índices ou do PDF importa `precos.json`. Só a validação e o gerador da 8b o leem.
- **Teste sobre o build:** nenhum arquivo de `out/` contém os valores ou a chave `precos` de um conteúdo de teste com preços conhecidos.
- **`npm run conferir`:** ganha verificações para o que não pode existir (por exemplo, `/precos.json` e `/content/precos.json` dão 404). Na 8b, ganha também `GET /api/cliente/precos` sem sessão = 401.

### 6.7 Conferência da 8a no ar

O João publica alguns preços de teste, ou os de verdade, e o agente confere por fora:

- o commit novo tem `content/precos.json`;
- o site continua igual;
- o `conferir` dá tudo verde;
- nenhum arquivo público tem preço.

### 6.8 Detalhes decididos no plano (22/10/2026)

Plano: [2026-10-22-fase-8a-precos-no-painel.md](../plans/2026-10-22-fase-8a-precos-no-painel.md), conferido num protótipo com replay tarefa a tarefa (os testes de cada tarefa falham antes do código e passam depois) e com o texto do plano aplicado do zero, que deu igual ao protótipo.

- **No painel, os preços são um quinto arquivo global do rascunho** (como Cores e Linhas). O rascunho guarda o que a pessoa digitou, e a publicação grava os preços podados, só dos itens que ainda existem. Desfazer a exclusão de um produto antes de publicar devolve o preço dele.
- **A primeira publicação de um preço cria o arquivo:** o commit diz "Painel: cria Preços", e as seguintes, "Painel: altera Preços".
- **Campo com valor que não se lê:** fica em vermelho com "Use um valor como 7,80." e não é guardado. Isso segue o padrão do código da cor (Cores), em vez de travar o "Publicar agora".
- **O preço mudado** fica com fundo amarelo-claro e o publicado riscado embaixo; o leitor de tela ouve "Publicado: 7,80". Vale para um preço digitado, colado ou reajustado.
- **A busca** acha pelo nome do produto (sem acento nem maiúscula) ou pela REF, a do tamanho ou a geral. Os produtos inativos aparecem no fim, marcados "inativo".
- **Colar** desce pela lista que está na tela (com a busca ou o filtro, a lista filtrada). Uma linha com tabulação (mais de uma coluna) recusa a colagem toda. A tela diz quantos preços foram colados e quantas linhas sobraram.
- **Reajuste:** o percentual aceita até 2 casas, de −99,99 a 1.000, e não pode ser zero. O exemplo da janela é o primeiro item com preço numa categoria marcada. O aviso depois de aplicar diz o percentual, as categorias e quantos preços mudaram.
- **"Descartar alterações dos preços"** só aparece com preço mexido, e pede confirmação.
- **No celular, o menu do painel tem 6 telas.** Os rótulos curtos passam para a Archivo estreita, porque em 304 px a mono não cabe em "HISTÓRICO". Com "Clientes" na 8b, serão 7 telas, e o menu do celular precisa ser medido de novo.
- **A cópia fixa dos testes ganha `precos.json`,** com um preço-sentinela (R$ 98.765,43) que o e2e procura em todo o `out/`. O `content/` de verdade não muda: o arquivo nasce na primeira publicação pelo painel.
- **O `npm run conferir` passa a 13 conferências,** com "Preços fora do site público" (`/precos.json` e `/content/precos.json` dão 404).
- **O guia do painel ganha a seção 15, "Preços",** no fim, para não renumerar as referências a outras seções. Ela tem duas capturas novas, e as três capturas que mostram o menu foram refeitas.

## 7. Fase 8b: área do cliente

### 7.1 Arquitetura

```
Navegador (site estático)                 Pages Functions (/api/*)                 Fora
 /entrar, /cadastro, /conta, /privacidade  /api/cliente/*  (sessão do cliente)  ── D1 "DB": clientes, códigos, sessões, tentativas
 cabeçalho, grade, pedido (com sessão)     /api/clientes/* (sessão do painel)    ── Resend (e-mail, chave secreta)
 painel /admin/clientes                    preços: módulo gerado no build         ── Turnstile (verificação contra robôs)
```

- **Banco D1** com o binding `DB` (decisão do agente: o banco grátis da Cloudflare, já previsto na §5 da spec das melhorias). O D1 guarda os dados dos clientes, os códigos, as sessões e as tentativas. Os dados pessoais **nunca vão para o Git**.
- **Preços nas Functions** (decisão do agente):
  - **Caminho principal:** o build lê `content/precos.json` e gera um módulo que só as Functions importam, por exemplo em `src/lib/api/`. As Functions de hoje já importam código de `src/lib/api/`, e o Pages empacota isso.
  - **Primeira tarefa do plano da 8b:** confirmar num deploy de prévia que o Pages compila as Functions **depois** do comando de build, para o módulo gerado entrar no pacote.
  - **Plano B, se não entrar:** a Function lê `content/precos.json` pela API do GitHub com o token que já existe, guardado no Cache API por commit.
  - **Nos dois casos,** o preço nunca passa pelo `out/`.
- **E-mail pelo Resend**, pela API REST com a chave no segredo `RESEND_API_KEY`. Remetente `Pacce Coleiras <catalogo@pacce.com.br>`, com "responder para" o e-mail da loja de Configurações (`pacce@pacce.com.br`) (decisão do agente).
- **Turnstile** (verificação contra robôs, grátis), decisão do agente:
  - Fica nas telas que mandam e-mail: pedir código para entrar e pedir cadastro.
  - Carrega só nessas páginas.
  - A Function confere o token antes de qualquer gravação ou envio.
- **Código das Functions:** tudo em `src/lib/api/`, com as rotas finas em `functions/api/`, no padrão de hoje. O roteador (`tratarApi`, em `src/lib/api/roteador.ts`) hoje só entende `/api/<nome>` e passa a entender `/api/cliente/*` e `/api/clientes/*`.
- **Testes locais:** um D1 de mentira (por exemplo com `node:sqlite`, nativo do Node 24) e uma caixa de saída de e-mail de mentira, como o GitHub de mentira de hoje. Assim o painel local e os testes ponta a ponta rodam sem conta nenhuma.
- **Prévias** (`<número>.catalogo-3yn.pages.dev`): o D1 só é ligado em Produção (decisão do agente). Nas prévias, a área do cliente responde "indisponível" e nunca toca dados reais.

### 7.2 Pedir cadastro (`/cadastro`)

- **Campos obrigatórios:** razão social, CNPJ (validado como hoje), contato, e-mail, CEP, rua, número, bairro, cidade e UF (lista).
- **Campos opcionais:** nome fantasia e complemento.
- Os exemplos em cinza dentro das caixas seguem o padrão da 7a.
- **Caixa obrigatória:** "Li a Política de Privacidade e concordo com o uso destes dados para o cadastro e os pedidos", com link.
- **Fluxo:**
  1. O cliente preenche e toca "Enviar pedido de cadastro", com a verificação do Turnstile.
  2. A Function manda um **código de confirmação** para o e-mail informado e guarda só o código. Os dados do formulário continuam no navegador.
  3. O cliente digita o código. A Function confere e grava o cliente com a situação **pendente**.
  4. O e-mail **"Novo pedido de cadastro"** vai para o e-mail da loja, com o nome, a cidade e o link para `/admin/clientes`.
  5. A tela mostra: "Recebemos seu pedido de cadastro. A loja vai analisar e você recebe um e-mail quando ele for aprovado."
- **E-mail que já tem cadastro:** se ele está ativo, depois do código a tela diz "Este e-mail já tem cadastro" e leva a `/entrar`. Se está pendente, diz que o pedido já está em análise. Como só aparece depois do código, isso não revela nada a quem não é dono do e-mail.
- **CNPJ repetido:** é permitido, porque pode ser outra pessoa da mesma empresa com outro e-mail. O painel avisa a loja com "CNPJ já cadastrado em <cliente>" (decisão do agente).
- **Link:** `/cadastro` fica a partir de `/entrar` ("Ainda não tem cadastro? Pedir cadastro").

### 7.3 Entrar (`/entrar`)

1. **Pedir o código:** o cliente informa o e-mail e toca "Enviar código", com a verificação do Turnstile.
2. **Situações do e-mail:**
   - **Ativo:** a Function manda o código.
   - **Pendente, bloqueado ou desconhecido:** nada é enviado, e a tela é **a mesma** para os quatro casos: "Se este e-mail tiver cadastro aprovado, o código chega em até um minuto. Confira o spam." Há links para pedir cadastro e falar com a loja pelo WhatsApp (decisão do agente: não revelar quem é cliente).
3. **Digitar o código:** 6 números em 6 casas, que aceitam colar e o preenchimento automático do celular (`autocomplete="one-time-code"`).
4. **Regras do código:**
   - vale **30 minutos**;
   - aceita **5 tentativas**, e depois disso é preciso pedir outro;
   - pedir um código novo invalida o anterior.
5. **Ao acertar:** a sessão começa e o cliente volta para a página de onde veio, ou para `/conta`.

### 7.4 Sessão

- **Cookie `pc_cliente`**, separado do `ra_sessao` do painel. Ele tem um token aleatório de 32 bytes, e o D1 guarda só o hash. Atributos: `HttpOnly; Secure; SameSite=Strict; Path=/api`.
  - O `Strict` funciona mesmo para quem chega por um link do WhatsApp: a página é estática, e o cookie vai nas chamadas que a própria página faz à API.
- **Duração:** **6 meses a partir da entrada**, sem renovar sozinha (decisão do agente). O Chrome limita cookies a 400 dias, então 6 meses cabe.
- **A sessão consulta o banco a cada chamada.** Bloquear ou excluir o cliente derruba as sessões na hora, e mudar a categoria vale na próxima carga de preços.
- **"Sair"** apaga a sessão no banco, o cookie e o que o navegador guardou da conta. Os itens do pedido em montagem continuam: eles não têm preço nem dado da conta (§7.7).
- **Sinal no navegador (decisão do agente):** ao entrar, o site grava no `localStorage` só um sinal com o nome de exibição (o nome fantasia, ou a razão social). Sem esse sinal, a página **não chama a API**, e o visitante anônimo não paga nada. Um 401 apaga o sinal.

### 7.5 Tela "Clientes" no painel (`/admin/clientes`)

- **Na navegação:** "Clientes (N)", em que N é o número de pedidos de cadastro pendentes.
- **Valem na hora, sem Publicar,** porque gravam no D1 pelas rotas `/api/clientes/*`, protegidas pela sessão do painel.
- **"Aguardando aprovação":** os pedidos pendentes primeiro, com todos os dados e o aviso de CNPJ repetido. Cada um tem os botões **"Aprovar como Lojista"**, **"Aprovar como Atacado"** e **"Recusar"**.
  - **Recusar** pede confirmação, apaga o pedido e manda o e-mail de recusa.
- **Lista dos clientes:** razão social, cidade/UF e categoria, com busca por nome, CNPJ ou e-mail. A 8c acrescenta o "Último pedido".
- **Ficha do cliente:**
  - edita todos os dados, inclusive o e-mail e o CNPJ;
  - muda a categoria;
  - **"Bloquear"** e "Desbloquear": o bloqueado não entra e perde a sessão na hora;
  - **"Excluir"**, com confirmação: apaga tudo, como na §7.9.
- **"+ Novo cliente":** a loja preenche os mesmos campos obrigatórios e escolhe a categoria. O cliente nasce **ativo** e recebe o e-mail de boas-vindas. O e-mail fica confirmado no primeiro código que ele usar.
- **Erros:** se o envio de um e-mail falhar (limite diário, Resend fora do ar), a ação na tela continua valendo e o painel avisa "O e-mail não foi enviado; avise o cliente pelo WhatsApp."

### 7.6 E-mails

Todos em português, com texto simples e uma versão HTML curta com o logo e as cores da Pacce. Nada de propaganda.

| E-mail | Para | Quando |
|---|---|---|
| Código de acesso ("Seu código de acesso: 482 913") | Cliente | Pediu para entrar |
| Código de confirmação do cadastro | Quem pede cadastro | Enviou o formulário |
| Novo pedido de cadastro | Loja (e-mail de Configurações) | Cadastro confirmado |
| Cadastro aprovado, com o link para entrar | Cliente | Loja aprovou |
| Boas-vindas, com o link para entrar | Cliente | Loja cadastrou pelo painel |
| Cadastro não aprovado: "fale com a loja pelo WhatsApp (49) 3555-2636", com o número lido de Configurações | Quem pediu | Loja recusou |

- **Orçamento:** o plano grátis do Resend manda 100 por dia, com folga para dezenas de clientes.
- **Limites contra abuso** (decisão do agente; o construtor pode ajustar os números):
  - até 5 códigos por e-mail por hora;
  - até 20 códigos por IP por hora;
  - até 5 pedidos de cadastro por IP por dia.
  - Os limites são contados no D1, que aceita 100.000 gravações por dia, e não no KV.
- **Quando o envio falha,** a tela diz "Não foi possível enviar o e-mail agora. Tente de novo em alguns minutos ou fale com a loja pelo WhatsApp."

### 7.7 O site para quem está logado

- **Cabeçalho:**
  - **Anônimo:** um link "Entrar".
  - **Logado:** um botão com o nome de exibição e um menu com "Minha conta" e "Sair".
  - Precisa caber em 320 px junto com o logo e o botão "Pedido". Esse foi o limite apertado da 7a: o nome encolhe com reticências.
  - Com JavaScript desligado, fica o "Entrar".
- **Preços:**
  - As páginas que mostram preço (produto e pedido) pedem `GET /api/cliente/precos`, que devolve só `{ produtoId: { valorId: centavos } }` da categoria do cliente, com `Cache-Control: private, no-store`.
  - O navegador guarda os preços só na memória da página (decisão do agente): nada no `localStorage`, para não ficarem num computador compartilhado depois de "Sair".
- **Página do produto:**
  - **Planilha do computador:** ganha a coluna **"Preço un."** depois de "Medida" e a coluna **"Valor"** (quantidade × preço) no fim, com o total em reais no rodapé.
  - **Sanfona do celular e lista de um eixo:** o preço aparece ao lado da medida de cada tamanho ("2 × 47 cm · R$ 9,60/un.").
  - **Produto sem eixo:** o preço fica junto da quantidade.
  - **Barra fixa:** "31 un. · R$ 310,40".
  - **Item sem preço:** aparece "sob consulta" no lugar do preço e do valor, e o total ganha "+ itens sob consulta".
- **Página do pedido:**
  - cada linha mostra "15 × R$ 9,60 = R$ 144,00", seguida do subtotal do produto e do total geral em reais;
  - "Dados da sua conta" aparece só para leitura, com o link "Alterar em Minha conta";
  - as observações continuam por pedido;
  - **Um pedido só** (decisão do agente): os itens continuam no `ra-pedido-v1`, como hoje, e valem com ou sem login. O que foi montado antes de entrar continua depois, e "Sair" não esvazia o pedido.
  - **Os dados da empresa digitados sem login** (o formulário de hoje, no mesmo `ra-pedido-v1`) ficam guardados e não se misturam com os da conta. Com login, a mensagem usa os da conta. Ao sair, o formulário volta a mostrar o que estava guardado.
- **Mensagem do WhatsApp de quem está logado:**

  ```
  *PEDIDO · Pacce Coleiras*
  Gerado em 22/10/2026 14:32 pelo catálogo online
  Loja: Pet Shop Exemplo Ltda (Pet Exemplo) · CNPJ 12.345.678/0001-90
  Cidade: Chapecó/SC · Contato: Maria Souza

  *1) Coleira Dupla de Polipropileno*
  Nº 05 (Ref. 1596): Preto 10 · Vermelho 5
    15 un. × R$ 9,60 = R$ 144,00
  Subtotal: 15 un. · R$ 144,00

  *2) Cinto para Carpinteiro em Couro Cromo*
  Couro (Ref. 1690): 6 un. × R$ 89,00 = R$ 534,00
  Subtotal: 6 un. · R$ 534,00

  *Total: 21 un. em 2 produtos · R$ 678,00*
  Obs.: …
  ```

  - **Item sem preço:** a linha diz "preço sob consulta", e o total diz "+ itens sob consulta".
  - **Mensagem longa:** a regra de hoje para mensagens acima do limite (copiar e abrir o WhatsApp) continua valendo.
  - **Sem login:** a mensagem é exatamente a de hoje.
- **Quem vê o quê:** o PDF, os cartões, a busca e o Open Graph continuam sem preço para todos.

### 7.8 Minha conta (`/conta`)

- **Dados da empresa:** todos os campos do cadastro. O cliente altera todos menos o **e-mail e o CNPJ**, que só a loja muda no painel (decisão do agente). As alterações valem na hora, sem nova aprovação.
- **Botões:** "Sair" e **"Excluir minha conta"**. A exclusão pede confirmação, apaga tudo (§7.9) e encerra a sessão.
- **Pedidos:** na 8b, a seção não aparece. A 8c acrescenta "Seus pedidos".
- **Sem sessão:** `/conta`, `/entrar` e `/cadastro` têm `noindex`, e `/conta` sem sessão leva a `/entrar`.

### 7.9 LGPD e Política de Privacidade

Proposta do agente, aceita pelo João ("de acordo"). Não é parecer jurídico. A spec recomenda que um advogado ou contador da loja revise o texto da Política.

- **Página `/privacidade`**, em português simples, ligada no rodapé, no formulário de cadastro e em "Minha conta". Ela diz:
  - **quem é o controlador:** a Pacce, com a razão social e o CNPJ da loja, que o João informa no plano da 8b;
  - **quais dados** o site guarda e **para quê:** cadastro, preços da categoria, pedidos e histórico;
  - **a base legal:** execução de contrato e procedimentos preliminares (LGPD, art. 7º, V);
  - **quem processa os dados:**
    - a Cloudflare guarda os dados (D1) e hospeda o site;
    - o Resend envia os e-mails;
    - os dois têm servidores fora do Brasil, o que caracteriza transferência internacional;
  - **por quanto tempo:** enquanto a conta existir;
  - **o cookie de sessão:** é estritamente necessário, então não há aviso de cookies;
  - **os direitos do titular e como exercê-los:** pela própria conta ou pelo e-mail da loja, que é o canal de privacidade. Por ser de pequeno porte, a loja não precisa nomear um encarregado, mas precisa desse canal (Resolução CD/ANPD nº 2/2022).
- **Só os dados listados:** nada de CPF, telefone ou data de nascimento.
- **Pedido de cadastro:** só fica guardado depois que o e-mail é confirmado. Recusar apaga o pedido. Códigos vencidos e sessões expiradas são apagados (limpeza feita aos poucos, nas próprias requisições).
- **Excluir apaga tudo, na hora:** o cliente, as sessões, os códigos e, a partir da 8c, os pedidos. Isso vale tanto pelo site quanto pelo painel.
  - A loja não é obrigada a guardar esse histórico: as notas fiscais ficam no sistema dela, e cada pedido continua no WhatsApp.
  - O backup automático do D1 (Time Travel) ainda guarda os dados por alguns dias, 7 no plano grátis segundo a documentação (conferir). A Política menciona isso.
- **Acesso:** só quem entra no painel com a senha da loja vê os dados dos clientes.
- **Proteção dos segredos:** os códigos ficam guardados com HMAC (segredo `CLIENTE_SEGREDO`) e os tokens de sessão só como hash.
- **Registros de erro:** não guardam e-mail, CNPJ, nome nem endereço.
- **`docs/operacao.md`** ganha uma seção "Incidente com dados de clientes": o que fazer e a comunicação à ANPD e aos clientes nos prazos da regulamentação, que o construtor confere na Resolução CD/ANPD nº 15/2024 e nos prazos diferenciados para pequeno porte.
- **Transferência internacional:** a adequação contratual (as cláusulas-padrão da ANPD com a Cloudflare e o Resend) fica registrada como ponto para a revisão jurídica da loja, e não para o código.

### 7.10 O que o João cria na 8b (com passo a passo do agente)

O agente nunca vê os valores secretos. Os passos vão para `docs/operacao.md`.

1. **Resend:**
   - criar a conta;
   - adicionar o domínio `pacce.com.br`;
   - colocar os registros pedidos no DNS: em geral DKIM e SPF/MX num subdomínio de envio, mais um DMARC se o domínio ainda não tiver;
   - esperar a verificação;
   - criar a chave e colar em `RESEND_API_KEY` no Pages, em Produção.
   - **Esta é a etapa que depende do DNS.**
2. **D1:**
   - criar o banco (por exemplo `catalogo-clientes`) no painel da Cloudflare;
   - ligar ao projeto Pages como `DB`, só em Produção;
   - aplicar o esquema da forma que o plano escolher, sempre um caminho que o João consiga seguir pelo painel ou com um comando guiado.
3. **Turnstile:**
   - criar o widget para `catalogo-3yn.pages.dev`, e depois para o domínio próprio se ele vier;
   - a chave pública entra como variável de build;
   - a secreta entra como segredo `TURNSTILE_SECRET`.
4. **`CLIENTE_SEGREDO`:** 32 bytes aleatórios, gerados numa janela do PowerShell fora do Claude Code, como o `SESSAO_SEGREDO`.
5. **Configurações do painel:** conferir o e-mail da loja, que recebe os avisos de cadastro.

### 7.11 Conferência da 8b no ar

- **Ponta a ponta com e-mails reais:** o João pede cadastro com um e-mail dele, aprova no painel como Lojista, entra com o código, vê os preços de Lojista e manda um pedido de teste para o WhatsApp da loja. Depois muda o cliente para Atacado e vê os preços de Atacado. Por fim, bloqueia, desbloqueia e exclui o cliente.
- **Por fora, o agente confere:**
  - o `conferir` tudo verde, inclusive o 401 sem sessão;
  - a página anônima sem nenhuma chamada a `/api`;
  - o PageSpeed das páginas públicas ≥ 90;
  - nenhum preço em `out/` nem no PDF.

### 7.12 A divisão da 8b e os detalhes decididos no plano da 8b1 (24/10/2026)

Decisões do agente, tomadas ao montar e conferir o plano da 8b1 num protótipo.

**A divisão**

- **Três partes.** A 8b inteira daria uns 25 passos num plano só. Dividida, cada parte tem um plano do tamanho dos da 8a e da 8a2, conferido num protótipo, e entra na `main` sozinha:
  - **8b1 · Clientes no painel:** a base (o banco, os e-mails) e a tela "Clientes".
  - **8b2 · Entrar e cadastro:** o que o cliente faz no site para ter conta.
  - **8b3 · Preços para o cliente:** os preços e a mensagem com valores, e a conferência da §7.11.
- **O site público não muda até a 8b3.**
  - A 8b1 só mexe no painel.
  - Na 8b2, o "Entrar" do cabeçalho só aparece quando a chave pública do Turnstile estiver no build. O João a cadastra por último, junto com o DNS e o Resend.
  - Sem o banco ligado (`DB`), toda rota de cliente responde "falta configurar", como nas prévias.
- **O banco pode vir antes do DNS.** Criar o D1 e ligá-lo ao projeto não depende de nada. O guia da 8b1 propõe fazer isso logo, para a loja já cadastrar os clientes de hoje enquanto o DNS não fica pronto. Até o e-mail ser ligado, a tela avisa que o cliente não recebe os avisos.

**O ponto aberto da §7.1 e da §13 (preços nas Functions)**

- **Resolvido sem módulo gerado.** O código das Functions importa `content/precos.json` (e `content/config.json`) direto, e o deploy empacota o JSON no Worker.
- **Conferido em 24/10/2026** com `wrangler pages functions build` (4.147.0), o mesmo passo que o Pages roda: o conteúdo dos dois arquivos entrou no `index.js` do Worker.
- O preço continua fora do `out/`. O plano B (ler pela API do GitHub) não é necessário.
- A 8b1 já usa esse caminho para o nome, o e-mail e o WhatsApp da loja nos e-mails. Uma mudança em Configurações vale a partir do deploy seguinte.

**O banco**

- **O esquema se aplica sozinho,** em versões (tabela `esquema`), na primeira requisição que encontra o banco atrás. O João só cria o banco e o liga ao projeto como `DB`, sem colar SQL em lugar nenhum.
  - A 8b1 cria a tabela `clientes`. A 8b2 acrescenta sessões, códigos e tentativas como uma versão nova.
  - Duas requisições ao mesmo tempo num banco vazio não quebram nada: a segunda vê a versão já aplicada e segue.
- **Os ids são `AUTOINCREMENT`:** o de um cliente excluído nunca volta. Assim, uma aba velha do painel não mexe num cliente novo.
- **Como os dados ficam guardados:**
  - o e-mail é único, em minúsculas e sem espaços;
  - o CNPJ fica sem pontuação, aceitando o alfanumérico;
  - o CEP fica só com os números;
  - nome fantasia e complemento vazios são texto vazio.
- **A situação:**
  - pendente: sem categoria;
  - ativo: com categoria;
  - bloqueado: guarda a categoria.
  - O banco recusa um ativo sem categoria.
- **Limites do plano grátis,** conferidos em 24/10/2026:
  - 500 MB por banco e 5 GB por conta;
  - 50 consultas por requisição;
  - o histórico automático (*Time Travel*) guarda 7 dias.

**A API da tela Clientes**

- **Seis rotas,** uma Function cada, em `functions/api/clientes/`:
  - `lista` (GET): todos os clientes de uma vez, porque são dezenas; a busca é no navegador;
  - `salvar`: cadastra, ou altera quando vem com `id`;
  - `aprovar`, `recusar`, `bloquear` e `excluir`.
- **Todas exigem a sessão do painel.** Os POST também exigem o Origin do site e JSON, como as rotas de hoje. Nada vai para os registros de erro além do tipo do erro.
- **As regras de situação valem no servidor:**
  - aprovar e recusar só valem para quem está pendente;
  - bloquear só vale para quem está ativo, e desbloquear, para quem está bloqueado.
  - Se o cliente mudou em outra aba, a resposta é 409 "Este cliente mudou em outra tela. Atualize a lista."
- **A validação dos dados é a mesma no navegador e no servidor,** num arquivo sem zod (`src/lib/clientes/dados.ts`), porque as Functions não carregam pacotes de fora.
- **O e-mail que não sai nunca desfaz a ação.** A resposta diz "falhou", e a tela pede para avisar o cliente pelo WhatsApp, como na §7.5.

**Os e-mails**

- **O remetente** é o nome da loja (de Configurações) com `catalogo@pacce.com.br`. O "responder para" é o e-mail da loja em Configurações.
- **O "logo"** é o nome da loja em amarelo numa faixa marinho, sem imagem: os programas de e-mail costumam bloquear imagens, e o logo do site é SVG, que o Gmail não mostra.
- **No Resend,** o rastreamento de aberturas e de cliques fica desligado.

**A tela Clientes**

- **No menu,** "Clientes" fica depois de "Preços". O número de pedidos pendentes é lido ao abrir o painel e atualizado pela própria tela. Sem banco, o número só não aparece.
- **Na barra de baixo do celular,** as 7 telas cabem com a Archivo a 62,5% e 10 px abaixo de 360 px de tela. Medido no navegador: "Produtos" e "Histórico" ocupam 39 px dos 43 de cada tela em 304 px.
- **A ficha abre na própria tela,** no lugar da lista, com "← Voltar para a lista". Ao cadastrar, nenhuma categoria vem marcada, para a loja não aprovar alguém como Lojista sem querer. Ao corrigir um pedido pendente, a categoria não aparece: ela vem na aprovação.
- **Quando os e-mails ainda não estão ligados,** a tela avisa que aprovar, cadastrar e recusar funcionam, mas o cliente não recebe o aviso.
- **O `npm run conferir`** passa a ter 14 conferências. A nova confere que `/api/clientes/lista` dá 401 sem a sessão do painel.

### 7.13 Os detalhes decididos no plano da 8b2 (25/10/2026)

Decisões do agente, tomadas ao montar e conferir o plano da 8b2 num protótipo, para o João conferir lendo.

**O banco e os segredos**

- **A versão 2 do esquema** cria três tabelas:
  - `sessoes`: o hash do token, o cliente e quando vence;
  - `codigos`: um por e-mail e finalidade (`entrar` ou `cadastro`), com o HMAC, as tentativas e quando vence;
  - `tentativas`: o que os limites contam.
- **A versão 1 fica travada** por um teste que confere o texto dela.
- **Bloquear e excluir derrubam as sessões** na mesma transação, com exclusões explícitas: não dependem do `ON DELETE CASCADE`, porque a fidelidade do D1 de verdade às chaves estrangeiras não foi conferida. Excluir apaga também os códigos do e-mail.
- **O código:**
  - é sorteado sem viés e guardado como HMAC do `CLIENTE_SEGREDO`;
  - o HMAC amarra o código ao e-mail e à finalidade: o de entrar não serve para o cadastro;
  - um código novo invalida o anterior;
  - a quinta tentativa errada apaga o código.
- **A sessão:** o token tem 32 bytes, e o banco guarda só o hash SHA-256. O cookie `pc_cliente` vale 183 dias, só em `/api`.
- **A faxina** (códigos, sessões e tentativas vencidos) roda junto de cada pedido de código.

**Entrar e pedir cadastro**

- **Os limites contra abuso:**
  - 5 códigos por e-mail por hora;
  - 20 códigos por conexão por hora;
  - 5 pedidos de cadastro por conexão por dia.
- **Pedir o código de entrar:** o e-mail sai depois da resposta (o `waitUntil` da Cloudflare), para o tempo da resposta também não dizer se o e-mail tem cadastro. Por isso, uma falha nesse envio não aparece para a pessoa (a tela já diz para conferir o spam e falar com a loja).
- **O código de um cliente bloqueado** nos 30 minutos de validade não abre a sessão.
- **Pedir o código do cadastro:** o código vai para qualquer e-mail, e uma falha no envio aparece na tela ("Não foi possível enviar o e-mail agora…").
- **O cadastro:**
  - o servidor exige o aceite da Política;
  - um e-mail que já tem cadastro ("Este e-mail já tem cadastro. Entre com ele.") ou pedido em análise só aparece depois do código certo;
  - o aviso à loja sai depois da resposta.
- **Sete rotas** em `functions/api/cliente/`:
  - `codigo`, `entrar`, `sair` e `cadastro`, sem sessão;
  - `conta` (GET), `dados` e `excluir`, com a sessão do cliente.

  A sessão do painel não abre nenhuma delas, e o cookie do cliente não abre o painel.
- **O campo do código** é uma caixa só, com as 6 casas desenhadas: colar "482 913" e o preenchimento automático do celular funcionam sem truque, e o leitor de tela lê um campo só. A spec falava em "6 casas"; o efeito na tela é o mesmo.

**Minha conta**

- **O e-mail e o CNPJ** que a página mandar são trocados pelos do banco: só a loja muda os dois.
- **Se a loja mudou o cadastro** depois que a tela abriu, 409, e a tela oferece "Recarregar os dados". É a mesma concorrência otimista da ficha do painel.
- **A conta carrega uma vez,** ao abrir a página. Sem o sinal no navegador, a página vai para Entrar sem chamar a API.

**O site**

- **O sinal** fica em `pc-cliente-v1`, só com o nome de exibição. Um 401 de qualquer rota o apaga.
- **Depois de entrar,** a pessoa volta só para uma página do próprio site, fora do painel e das telas de entrar e de cadastro. Senão, vai para Minha conta.
- **A chave de mentira `teste-local`:** com ela, a página não carrega o script da Cloudflare e entrega um token que só o Turnstile de mentira dos testes aceita. O build de teste liga a área com ela.
- **No celular, "Entrar" e a conta vão para dentro do menu,** que passa a se chamar "Menu". No computador, ficam na barra. No protótipo, um quarto botão de 44 px na barra espremia o logo para 13 px em 320 px, com itens no pedido.
- **As páginas `/entrar`, `/cadastro` e `/conta`** têm `noindex` (meta e `X-Robots-Tag`). Sem a chave pública no build, dizem "A área do cliente ainda não está disponível".

**A Política de Privacidade e a operação**

- **A razão social e o CNPJ da loja** viram dois campos opcionais em Configurações. A Política os mostra, ou o nome da loja quando estão vazios. A data da Política é 25/10/2026.
- **O link para a Política** fica no rodapé de todas as páginas, desde já. É o único acréscimo ao site público antes de a área ser ligada.
- **`docs/operacao.md` ganha a seção 12, "Incidente com dados de clientes":**
  - comunicar a ANPD e os clientes em 3 dias úteis; a loja de pequeno porte tem o dobro, 6 dias úteis;
  - completar a comunicação em até 20 dias úteis;
  - guardar o registro por 5 anos.

  Os prazos são das Resoluções CD/ANPD nº 15/2024 e nº 2/2022, conferidos em 25/10/2026, e a seção pede que o advogado ou o contador da loja confira.
- **A seção 11.4 dá a ordem para ligar a área:**
  1. o banco, com a conferência do D1 de verdade: e-mail repetido, bloquear e excluir;
  2. o `CLIENTE_SEGREDO` e o Turnstile (11.3), que não dependem do DNS;
  3. o Resend;
  4. por último, a `NEXT_PUBLIC_TURNSTILE_SITE_KEY`, que faz o "Entrar" aparecer.
- **O `npm run conferir`** passa a 15 conferências. Com o banco ainda desligado, a nova passa dizendo "no ar, ainda sem o banco".

### 7.14 Os detalhes decididos no plano da 8b3 (02/11/2026)

Decisões do agente, tomadas ao montar e conferir o plano da 8b3 num protótipo, para o João conferir lendo. Nenhuma muda o que a spec já decidiu: são detalhes de construção.

**Os preços nas Functions**

- **O caminho de sempre, sem módulo gerado.** `Dependencias.precos` vem de `content/precos.json`, importado direto como o `config.json`. Conferido de novo com `wrangler pages functions build` (4.147.0): o conteúdo do arquivo entra no `index.js` do Worker. Um preço publicado no painel chega ao cliente no deploy da própria publicação (o **No ar ✓**), porque o site e as Functions saem juntos. O servidor local e os testes passam os preços deles.
- **`GET /api/cliente/precos`** devolve `{ <id do produto>: { <id do valor do eixo principal, ou "_">: centavos } }`, só com os itens que têm preço na categoria do cliente. O que não tem preço fica de fora, e o site mostra "sob consulta".
- **Sem sessão é 401 antes de tocar o banco.** Se o pedido não traz um cookie com a forma de um token, a resposta é 401 sem abrir o D1. O visitante anônimo nunca gasta uma consulta, e a 16ª conferência do site no ar passa com a área desligada. A resposta vem com `Cache-Control: private, no-store`.
- **Produto inativo:** a resposta traz também os preços deles, porque a Function não tem o catálogo. O site só pergunta pelos produtos que existem, e um preço sozinho não identifica nada.

**No navegador**

- **Os preços e a conta chegam juntos, só na memória da página** (`area-na-memoria`): são duas chamadas ao mesmo tempo, e a página só mostra valores quando as duas voltam. Nada vai para o `localStorage` além do sinal com o nome, e um teste de guarda confere isso no código do site.
- **Quando a busca se repete:**
  - nas páginas de produto, o que já está na memória vale por 5 minutos;
  - a página do pedido busca de novo sempre que abre, para a mensagem sair com os preços e os dados de agora, e mostra o que já tinha até o novo chegar;
  - mudar a categoria na ficha vale na próxima vez que o cliente abre o pedido ou recarrega a página;
  - bloquear derruba na hora: a próxima chamada dá 401, o sinal some e a página volta a ser a de quem não entrou.
- **Se a busca falha,** a página diz "Não foi possível carregar os seus preços", com "Tentar de novo", e segue sem valores. O pedido volta ao formulário de sempre e sai sem valores, como o de quem não entrou. Se já havia preços na memória, uma falha de renovação mantém os que havia.
- **Sair apaga tudo da memória,** e uma resposta que chega depois de sair não vale para quem entrar em seguida.

**A página do produto**

- **Planilha:** a coluna "Preço un." vem depois de "Medida", e a coluna "Valor" depois de "Total". O rodapé tem o total em reais.
- **Sanfona e lista de um eixo:** "1,5 × 33 cm · Ref. 1593 · R$ 7,80/un.".
- **Sem eixos:** o preço fica junto da quantidade.
- **Barra fixa:** "Total desta grade: 31 un. · R$ 310,40".
- **Eixo principal de cor** tem um preço só (§6.1), mostrado em cada linha da lista.
- **"Sob consulta":** o tamanho sem preço diz "sob consulta". O total diz "R$ 144,00 + itens sob consulta", e, quando nenhum item tem preço, só "sob consulta".

**O pedido e a mensagem**

- **Cada linha** mostra "15 × R$ 9,60 = R$ 144,00" (na mensagem, "15 un. × …"), seguida do subtotal do produto e do total geral. Linha sem preço: "6 un. · preço sob consulta".
- **"Dados da sua conta"** mostra razão social, nome fantasia, CNPJ, cidade/UF e contato (o endereço não vai na mensagem, então também não aparece aqui), com o link "Alterar em Minha conta". A única caixa para digitar é a das observações, que continua por pedido.
- **Enquanto os preços chegam,** a coluna do formulário diz "Carregando os seus preços…" e ainda não oferece o envio.
- **O que foi digitado antes de entrar** no formulário do lojista continua guardado e não se mistura com a conta: se o login acabar, o formulário volta como estava.
- **A mensagem** segue o desenho da §7.7. Com cores, a conta de cada linha vem numa linha só dela, recuada. Sem cores, vem no fim da própria linha ("Couro (Ref. 1690): 6 un. × R$ 89,00 = R$ 534,00"). Sem eixos não há "Subtotal", como na mensagem de quem não entrou. Ela nunca diz a categoria.
- **O clique que abre o WhatsApp continua sem esperar nada:** os preços e os dados já estão na memória, então a regra da mensagem longa (copiar e abrir o WhatsApp) é a mesma.

**Detalhes de construção**

- **As contas são funções puras** (`src/lib/pedido/valores.ts`, em centavos inteiros): servem ao site agora e à 8c depois, no servidor, para gravar o histórico.
- **A formatação em reais** (`reaisComSimbolo`) repete a do painel, porque a guarda de isolamento dos preços não deixa o site importar nada de `lib/precos/`. Um teste amarra as duas.
- **Mais guardas de vazamento:**
  - nenhum arquivo do `out/` traz os preços da cópia fixa escritos como o site os escreve;
  - o texto de cada PDF é lido de verdade e não tem "R$" nem os valores da cópia fixa;
  - a resposta de preços não tem "lojista", "atacado" nem "categoria";
  - a 16ª conferência confere o 401 sem sessão e o `no-store`.
- **Nos testes ponta a ponta,** os clientes de preços são cadastrados pelo painel, cada um com o seu e-mail: um e-mail só pode pedir 5 códigos por hora (§7.6), e o cliente dos outros testes já usou os dele.
- **Ligar a área e conferir** fica nas seções 11.4 e 11.5 de `docs/operacao.md`, com o guia do agente.

## 8. Fase 8c: histórico e repetir pedido

- **O envio pelo WhatsApp não muda:** um toque, e a mensagem sai na hora, **sem número de pedido** (decisão do agente, depois da revisão).
  - Hoje `src/componentes/pedido/EnvioPedido.tsx` abre o `wa.me` e copia a mensagem longa **dentro do próprio clique**, sem esperar nada. Se ele esperasse a resposta da API, o Safari do iPhone bloquearia a aba e a cópia.
  - Pôr o número na mensagem exigiria um segundo toque, ou reservar números de pedidos nunca enviados.
  - Como a loja não tem tela de pedidos para procurar um número, ele não vale esse custo.
- **Gravar ao enviar, em segundo plano:**
  - No mesmo clique, logo depois de abrir o WhatsApp, o site manda os itens, as observações e um **identificador do pedido** gerado no navegador para `POST /api/cliente/pedidos`, com `fetch(..., { keepalive: true })`, para a gravação terminar mesmo se o celular trocar de aplicativo.
  - A Function confere os itens contra o catálogo e **calcula os preços no servidor**, sem confiar nos preços do navegador.
  - Ela guarda uma **cópia completa:** nomes, rótulos, REFs, quantidades por célula, preço unitário, subtotais, total e observações.
- **Catálogo para conferir os itens:** o mesmo módulo gerado no build da §7.1, ou o `catalogo.json` lido dos arquivos do próprio deploy. A escolha fica com o construtor.
- **Reenvio sem duplicar:** o identificador fica no navegador até o pedido mudar ou ser limpo. Reenviar o mesmo pedido, por exemplo depois de "Não, manter", grava por cima da mesma cópia, e o servidor ignora o repetido. O diálogo "Conseguiu enviar?" continua como hoje.
- **Número:** sequencial único da loja (1, 2, 3…), gerado pelo D1. Aparece só em "Seus pedidos" e no painel.
- **Se a gravação falhar,** o WhatsApp já foi aberto, e nada se perde do pedido. Na próxima vez que o cliente abrir o pedido ou "Minha conta", o site avisa "Um pedido enviado em <data> não entrou no seu histórico" e tenta de novo com o mesmo identificador, até 24 horas depois.
- **"Seus pedidos" em "Minha conta":**
  - lista do mais novo para o mais antigo, 20 por página, com número, data, unidades e total;
  - o detalhe mostra a cópia com os preços do dia;
  - **"Repetir"** coloca as mesmas quantidades no pedido atual. Se o pedido atual tiver itens, o site pergunta antes de substituir. A reconciliação de hoje tira o que saiu do catálogo e avisa. Os preços mostrados são os de hoje.
- **Painel:** a lista de clientes ganha "Último pedido" (número e data), e a ficha mostra quantos pedidos o cliente tem. Continua sem tela de pedidos.
- **Exclusão:** excluir o cliente apaga os pedidos dele (§7.9).
- **Espaço:** uma cópia ocupa poucos KB, e os 5 GB do D1 grátis sobram.

### 8.1 Os detalhes decididos no plano da 8c (03/11/2026)

Decisões do agente, tomadas ao montar e conferir o plano da 8c num protótipo, para o João conferir lendo. Nenhuma muda o que a spec já decidiu: são detalhes de construção.

**O que fica guardado**

- **A tabela `pedidos`** (versão 3 do esquema, as versões 1 e 2 não mudam): o número é o `AUTOINCREMENT`, da loja inteira, e nunca volta, nem depois de excluir um cliente. Cada pedido tem o identificador do navegador (único por cliente), a data, as unidades, o total e a cópia em JSON.
- **A cópia** tem, para cada produto, o nome, a REF, as quantidades por célula (é com elas que "Repetir" monta o pedido) e as linhas com preço unitário e valor (`null` é "sob consulta"), mais os subtotais, o total e as observações. Nunca a categoria.
- **Os valores são calculados no servidor** com os preços da categoria da sessão (as contas de `src/lib/pedido/valores.ts`, da 8b3) e com os produtos do `catalogo.json` do próprio deploy, lido pelo `ASSETS` das Pages Functions (conferido com `wrangler pages dev`). Produto que saiu do catálogo e célula que não existe ficam de fora; se não sobra nada, 400.
- **Os valores da cópia são os do momento da gravação.** Se um preço mudou nos minutos entre abrir o pedido e enviar, a cópia pode diferir da mensagem do WhatsApp. O detalhe diz "Os valores são os do dia do envio.".

**Gravar e reenviar**

- **`POST /api/cliente/pedidos`:** o `fetch` com `keepalive` sai logo depois do `window.open`, sem esperar e sem mostrar erro. O corpo tem até 48 KB e 100 produtos, e cada cliente grava até 30 pedidos por hora (cada reenvio conta).
- **O mesmo identificador do mesmo cliente grava por cima, com o mesmo número** (spec acima: "grava por cima da mesma cópia"). A gravação faz `UPDATE` e só depois `INSERT`: num teste no SQLite, `INSERT … ON CONFLICT DO UPDATE` gasta um número a cada reenvio, e o histórico pularia números.
- **O identificador** fica no navegador (`pc-envios-v1`) enquanto os produtos e as quantidades forem os mesmos, em qualquer ordem; muda quando o pedido muda; "Sim, limpar pedido" (pedido vazio) esquece os já gravados. As observações não contam para "o pedido mudou": reenviar com outra observação grava por cima.
- **A data do envio** vem do navegador e vale se for das últimas 24 horas (um reenvio guarda a data certa); senão, vale a do servidor.
- **Se a gravação falha,** o envio fica pendente no navegador, só com produtos, quantidades e observações (nunca preço), por até 24 horas e só para a conta que enviou. Ao abrir o pedido ou Minha conta, o site avisa "Um pedido enviado em … não entrou no seu histórico", tenta de novo sozinho com o mesmo identificador e diz quando entrou; há "Tentar agora". Se o servidor recusa (nada do pedido está mais no catálogo), o envio é descartado, com a explicação; sessão que acabou e limite de envios param as tentativas. "Sair" e "Excluir minha conta" apagam o que o navegador lembrava; um 401 não.

**Ver, repetir, painel e exclusão**

- **`GET /api/cliente/historico?pagina=N`** (20 por página, do mais novo; uma página que não existe vira a mais próxima) e **`GET /api/cliente/pedido?numero=N`** (o número de outro cliente é igual a um que não existe: 404). As duas respondem `private, no-store` e, sem sessão, 401 antes de tocar o banco.
- **"Seus pedidos"** fica em Minha conta, depois dos dados da empresa e antes de "Acesso e privacidade". O detalhe mostra a cópia como foi enviada.
- **"Repetir"** confere o catálogo de hoje (o que saiu fica de fora, e o aviso diz o quê), põe no pedido só os produtos e as quantidades (as observações não vão, e os dados digitados antes de entrar continuam) e pergunta antes de substituir um pedido com produtos. Se nada do pedido está mais no catálogo, o pedido atual não muda. Depois, oferece "Ver o pedido →" e não navega sozinho.
- **No painel,** `GET /api/clientes/lista` ganha `pedidos` (por id: quantos pedidos e o último), a lista diz "Último pedido: nº 42 · 03/11/2026" ou "Sem pedidos", e a ficha diz quantos pedidos o cliente tem.
- **Excluir** o cliente (pelo painel ou pela própria conta) apaga os pedidos na mesma transação.
- **A Política de Privacidade** (data de 03/11/2026) passa a dizer que o site guarda a cópia dos pedidos, que ela some com a conta e o que o navegador lembra de um envio que não entrou.
- **O `npm run conferir`** passa a 17 conferências: a nova confere que as três rotas do histórico dão 401 sem sessão e sem cache.
- **Custo:** gravar um pedido leva cerca de 0,5 ms de CPU, medido com o D1 de mentira (o limite do plano grátis é 10 ms).

### 8.2 O que a revisão independente mudou na 8c (03/11/2026)

A 8c foi construída como o plano e a §8.1 descrevem, com estes ajustes depois da revisão (cada um com teste). Onde há diferença, vale esta seção.

- **O envio já gravado também vence em 24 horas** (a §8.1 só dava prazo ao pendente), e fica esquecido quando a nova tentativa grava com o pedido já vazio. Sem isso, o mesmo pedido refeito dias depois, por exemplo com "Repetir", gravava por cima do antigo e a loja recebia dois pedidos pelo WhatsApp com um só no histórico.
- **Só a recusa do próprio servidor** (400 com o código `pedido-invalido`) descarta um envio pendente; um 400 de proxy ou da borda não diz nada do pedido, e ele continua pendente.
- **Uma gravação ainda a caminho** (primeira tentativa, no clique) não é tentada de novo nem vira o aviso "não entrou no seu histórico", mesmo que a pessoa limpe o pedido e a página monte o aviso de novo.
- **Só o botão "Enviar pelo WhatsApp" grava.** "Copiar pedido" não grava, e o pedido colado à mão no WhatsApp não aparece em "Seus pedidos" nem no painel; a tela vazia, o guia do painel e a seção 11.6 de `docs/operacao.md` dizem isso. O clique grava mesmo que a pessoa responda "Não, manter" depois.
- **O navegador guarda mais do que a §7.7 previa:** em `pc-envios-v1`, por até 24 horas, o e-mail da conta (é ele que separa os envios de duas contas no mesmo navegador), os produtos e as quantidades, e as observações só enquanto o envio é pendente. Nunca preço. A Política diz isso, e o que passou de um dia é descartado na próxima vez que a pessoa abre o pedido ou Minha conta.
- **Telas:** a observação do pedido quebra linha longa e respeita as linhas que a pessoa escreveu (um link comprido estourava 320 px); trocar de página em "Seus pedidos" e tocar em "Tentar agora" levam o foco ao título ou ao resultado, em vez de voltar ao topo.
- **Os avisos de exclusão** (Minha conta e a ficha do painel) dizem que o histórico de pedidos também é apagado.

## 9. Segurança (resumo)

- **Duas sessões que não se misturam:**
  - **Painel:** `ra_sessao`, senha, `/api/*` de hoje e `/api/clientes/*`.
  - **Cliente:** `pc_cliente`, código por e-mail, `/api/cliente/*`.
  - A rota de um nunca aceita a sessão do outro.
- **Todo `POST`:**
  - exige o `Origin` do site e `Content-Type: application/json`, como hoje;
  - responde com `Cache-Control: no-store`;
  - nunca tem seus dados pessoais registrados.
- **Proteções do código de acesso:**
  - código de 6 números, 30 minutos, 5 tentativas;
  - comparação em tempo constante;
  - limites por e-mail e por IP;
  - Turnstile ao pedir.
- **CPU:** HMAC e SHA-256 custam muito menos que o PBKDF2 do painel (≈ 4 ms medidos), e cabem nos 10 ms.
- **O preço só sai para sessão ativa.** A resposta de preços não carrega a categoria.
- **`_headers`:** `/conta`, `/entrar` e `/cadastro` ganham `X-Robots-Tag: noindex`.

## 10. Testes e conferência

- **Unitários:**
  - ler valores em reais;
  - reajuste com arredondamento, negativos e itens sem preço;
  - colar do Excel;
  - validação do `precos.json`;
  - montagem da mensagem com preços e "sob consulta";
  - cálculo de totais;
  - códigos (validade, tentativas, troca);
  - sessão (6 meses, bloqueio, exclusão);
  - limites;
  - exclusão completa.
- **Guardas de vazamento** (§6.6) e um teste de que a resposta de preços não contém "lojista" nem "atacado".
- **API:** com o D1 de mentira, o e-mail de mentira e o Turnstile de mentira, no padrão de `src/lib/api/*.test.ts`.
- **Ponta a ponta (Playwright, com o painel local):**
  1. pedir cadastro, ler o código na caixa de saída de mentira, confirmar;
  2. aprovar no painel como Lojista;
  3. entrar com código;
  4. ver preços na planilha e na sanfona;
  5. montar o pedido com totais;
  6. conferir a mensagem;
  7. trocar para Atacado e ver os outros preços;
  8. bloquear (preços somem);
  9. excluir;
  10. na 8c, histórico e repetir.
  - **Mais:** o axe nas páginas novas, no celular e no computador; o cabeçalho em 320 px; e uma página anônima sem nenhuma requisição a `/api`.
- **Guia do painel:** ganha as telas Preços e Clientes, com capturas novas.

## 11. Critérios de sucesso

1. Visitante anônimo: o site igual ao de hoje, nenhum preço em nenhum lugar e nenhuma chamada nova.
2. Cliente Lojista vê só os preços de Lojista; Atacado, só os de Atacado; nenhuma resposta revela a categoria.
3. Do pedido de cadastro ao primeiro preço visto, o tempo depende só da aprovação da loja: os e-mails chegam em até 1 minuto.
4. Reajuste de 8% em todos os preços com uma ação, conferido na tela antes de publicar.
5. PageSpeed (celular) ≥ 90 em desempenho e acessibilidade nas páginas públicas, como hoje.
6. Custo mensal de R$ 0.

## 12. Decisões do agente (para o João conferir lendo)

1. Os preços ficam num arquivo próprio no Git (`content/precos.json`), em centavos, separados dos produtos, e entram no ar com Publicar. O resto do cliente fica no banco D1.
2. Produto sem eixo, ou com eixo principal de cor, tem um preço só. "Sortidas" usam o preço do tamanho.
3. No reajuste, as duas categorias vêm marcadas e dá para desmarcar uma. O arredondamento é para o centavo, e um resultado nunca fica abaixo de R$ 0,01.
4. Colar uma coluna do Excel preenche os campos de baixo, na ordem da tela.
5. A tela "Entrar" é a mesma para e-mail ativo, pendente, bloqueado ou desconhecido, para não revelar quem é cliente.
6. O pedido de cadastro só chega à loja depois de o e-mail ser confirmado com código.
7. CNPJ repetido é aceito, com aviso no painel.
8. Nome fantasia e complemento são opcionais. O resto do cadastro é obrigatório, também quando a loja cadastra.
9. A sessão dura 6 meses a partir da entrada, sem renovar sozinha.
10. O cliente altera os próprios dados, menos o e-mail e o CNPJ.
11. A recusa manda um e-mail curto. O bloqueio derruba a sessão na hora.
12. O visitante anônimo não faz nenhuma chamada à API, porque um sinal no navegador só existe depois de entrar. Os preços não ficam guardados no navegador.
13. A mensagem do WhatsApp de quem está logado não diz a categoria, e a data dos preços é a do "Gerado em". Os dados da loja vêm da conta: razão social, nome fantasia, CNPJ, cidade e contato, sem endereço.
14. O e-mail sai de `catalogo@pacce.com.br`, e a resposta vai para o e-mail da loja.
15. O D1 fica só em Produção. As prévias não tocam dados de clientes.
16. O número do pedido (8c) **não vai na mensagem do WhatsApp**: ele aparece só no histórico e no painel. Reenviar o mesmo pedido não duplica a cópia. Esse ponto mudou depois da revisão: o esboço mostrava "Nº 42" na mensagem, mas isso travaria o envio no iPhone ou pediria um segundo toque.
17. O pedido gravado no histórico usa preços calculados no servidor e é gravado em segundo plano, sem atrasar o WhatsApp.
18. "Repetir" pergunta antes de substituir um pedido em andamento e usa os preços de hoje.
19. Há um pedido em montagem só, com ou sem login: entrar não esvazia o pedido, e "Sair" também não.
20. A 8b foi dividida em 8b1 (clientes no painel), 8b2 (entrar e cadastro) e 8b3 (preços para o cliente), e o site público só muda quando a 8b3 for ligada. Os detalhes da 8b1 estão na §7.12 (24/10/2026).
21. Os preços chegam ao cliente numa rota só, `GET /api/cliente/precos`, que sem sessão responde 401 antes de tocar o banco e nunca diz a categoria. No navegador ficam só na memória da página, e a página do pedido os busca de novo sempre que abre (§7.14).
22. "Sob consulta" aparece no lugar do preço de quem não tem preço na categoria dele, e o total ganha "+ itens sob consulta". Se os preços não chegam, a página e o pedido seguem sem valores, como os de quem não entrou (§7.14).
23. O pedido enviado é gravado em segundo plano, com os valores calculados no servidor e os produtos conferidos contra o `catalogo.json` do deploy. O mesmo identificador não duplica: grava por cima, com o mesmo número, e o número nunca volta. O que não entrou no histórico fica pendente no navegador (sem preço) e é tentado de novo por 24 horas (§8.1).
24. "Seus pedidos" mostra a cópia como foi enviada, "Repetir" usa o catálogo e os preços de hoje e não leva as observações, e excluir o cliente apaga os pedidos (§8.1).
25. Só "Enviar pelo WhatsApp" grava no histórico; o envio gravado também vence em 24 horas, e o navegador guarda o e-mail da conta nesse prazo, dito na Política (§8.2).

## 13. O que fica com o construtor

- Nomes de arquivos, rotas e tabelas, o esquema exato do D1 e como aplicá-lo (desde que o João consiga seguir).
- O texto dos e-mails e da Política (dentro do que está aqui), os números exatos dos limites contra abuso e a forma de limpar códigos e sessões vencidos.
- O desenho das telas novas dentro da identidade atual: marinho, amarelo e amarelo-claro, botões de ação amarelos, vermelho para erro, a família Oficina e os esboços do brainstorming como referência.
- **Ponto a confirmar no começo do plano da 8b:** se o módulo gerado no build entra no pacote das Functions (§7.1). Se não entrar, vale o plano B.
- **Dados que o plano da 8b pede ao João:** a razão social e o CNPJ da Pacce, para a Política.

## 14. Fase 8a2: preços pelo Excel (exportar e importar)

Pedido do João em 24/10/2026, com a 8a no ar: "quero incluir na spec um recurso de importar/exportar uma planilha do excel para atualizar os preços automaticamente". Ele pediu o mínimo de intervenção, então o desenho abaixo é do agente; as decisões estão marcadas para ele conferir lendo.

### 14.1 Como funciona

- A tela "Preços" ganha dois botões: **"Baixar planilha (Excel)"** e **"Importar planilha…"**.
- **Ida e volta (decisão do agente):** a planilha que se importa é a que o painel exporta. A loja baixa, muda os preços no Excel (à mão, com fórmulas, ou colando de outra planilha) e importa de volta.
- **Código do item:** cada linha leva o código do item, e é por ele que a importação acha o tamanho certo. A REF não serve para isso, porque 54 tamanhos de hoje dividem a REF do produto.
- **Importar não publica.** A importação muda o rascunho, como o reajuste. A loja confere na tela (preço mudado realçado, publicado riscado) e clica em Publicar. "Descartar alterações dos preços" volta tudo.

### 14.2 A planilha exportada

- **Arquivo:** um `.xlsx` de verdade, que abre direto no Excel, no LibreOffice e no Google Planilhas. O nome é `precos-pacce-AAAA-MM-DD.xlsx`, com uma aba "Preços".
- **Colunas, nesta ordem:** Linha · Produto · Tamanho ou variante · Medida · REF · Lojista · Atacado · Código (não altere).
- **Linhas:** uma por item, na ordem da tela (a ordem do catálogo, com os inativos no fim e "(inativo)" depois do nome do produto). O item único fica com "Tamanho ou variante" vazio.
- **Preços:** número com duas casas, que o Excel em português mostra como "7,80". Item sem preço fica com a célula vazia.
- **Aparência:** primeira linha em negrito e congelada, e larguras das colunas ajustadas ao conteúdo.
- **Quais preços (decisão do agente):** os que a tela mostra agora, com o rascunho, e não só os publicados.
- **O código:** `<id do produto>/<chave>`, como `coleira-dupla-de-polipropileno/n-02` ou `cinto-para-eletricista-em-couro-cromo/_`.

### 14.3 A importação

- **Arquivos aceitos:** o `.xlsx` (também depois de salvo de novo pelo Excel, pelo LibreOffice ou pelo Google Planilhas) e o `.csv` (decisão do agente: o "CSV (separado por vírgulas)" do Excel em português usa ponto e vírgula), até 2 MB. O arquivo é lido no navegador e não vai para servidor nenhum.
- **Colunas:** a importação lê a primeira aba e acha as colunas Lojista, Atacado e Código pelo título, em qualquer ordem. As outras colunas servem só para a pessoa se guiar e são ignoradas.
- **Valores:**
  - número (`7,8`, `7.80`, ou uma fórmula, que vale pelo resultado) ou texto no formato que o painel já aceita (`R$ 7,80`, `1.234,56`);
  - arredondado para o centavo;
  - célula vazia quer dizer sem preço.
- **Uma janela de resumo aparece antes de aplicar** (decisão do agente):
  - **o que muda:** quantos preços mudam, com a lista "produto, tamanho, categoria: antes → depois" (os 20 primeiros e "e mais N");
  - **o que fica igual:** quantos preços ficam iguais;
  - **avisos, que não impedem:** uma linha com código que não existe mais (produto ou tamanho excluído depois da exportação) é ignorada. Um item do catálogo que não está na planilha fica como está;
  - **erros, que impedem a importação inteira:** valor que não é preço, coluna Lojista, Atacado ou Código faltando, o mesmo código em duas linhas, e arquivo que não é planilha. Cada erro diz a linha e a coluna, para corrigir no Excel e importar de novo.
- **Aplicar:** muda o rascunho, e o aviso no alto diz "Planilha importada: N preços mudaram. Confira e clique em Publicar, ou descarte as alterações."

### 14.4 Construção (decisão do agente)

- **Sem dependência nova:** o painel escreve e lê o `.xlsx` sozinho (um `.xlsx` é um zip com XML).
  - Exportar grava o zip sem compressão.
  - Importar descompacta com o `DecompressionStream` do navegador (`deflate-raw`, que os navegadores atuais têm) e lê o XML com o `DOMParser`.
  - Só a primeira aba, com textos e números: textos compartilhados, textos na célula e o resultado das fórmulas.
- **Onde fica a lógica:** em `src/lib/precos/` (montar as linhas, ler a planilha, comparar com os preços), e ela passa pela guarda de isolamento como o resto.
- **Testes:**
  - a ida e volta: exportar e importar dá os mesmos preços;
  - planilhas montadas do jeito que o Excel grava: textos compartilhados, número com casa decimal longa (`7.8000000000000007`) e fórmula com resultado;
  - CSV com ponto e vírgula e com BOM;
  - cada erro e cada aviso da 14.3;
  - um e2e que baixa a planilha, importa uma versão mudada e publica.
- **Guia do painel:** a seção 15 ganha o passo a passo, com uma captura da janela de resumo.

### 14.5 Fora desta fase

- Importar uma planilha de outro sistema, com outras colunas e sem o código. Para isso, copie a coluna de preços para a planilha exportada, ou cole direto na tela (a colagem da 8a).
- Importar produtos, tamanhos ou REFs. A planilha só muda preços.

### 14.6 Detalhes decididos no plano (24/10/2026)

Plano: [2026-10-24-fase-8a2-precos-pelo-excel.md](../plans/2026-10-24-fase-8a2-precos-pelo-excel.md), conferido num protótipo com replay tarefa a tarefa e com o texto do plano aplicado do zero, que deu igual ao protótipo.

- **Arquivo baixado:** o mesmo conteúdo dá sempre o mesmo arquivo, porque o zip leva uma data fixa. As colunas de dinheiro usam o formato "#,##0.00" do próprio Excel. O título fica em negrito e congelado.
- **Reconhecer o arquivo:** o `.xlsx` é reconhecido pelo começo do arquivo, qualquer que seja o nome ("precos (1).XLSX" também vale). O `.csv` é reconhecido pelo nome. Outro tipo é recusado com "Escolha a planilha em .xlsx (a que o painel baixa) ou em .csv.". Acima de 2 MB, o arquivo é recusado antes de ser lido.
- **Ler o CSV:** o texto é lido em UTF-8 e, se não for UTF-8 válido, em Windows-1252 (o "CSV (separado por vírgulas)" do Excel em português). O separador é o mais frequente na primeira linha: ponto e vírgula, vírgula ou tabulação.
- **Achar as colunas:** pelo começo do título, sem acento nem maiúscula. "ATACADO (R$)" e "codigo" valem.
- **Ler os valores:** um número é lido em reais e arredondado para o centavo. Zero, negativo ou acima de R$ 999.999,99 é erro.
- **Linhas:**
  - uma linha toda vazia é pulada;
  - uma linha com código que não existe mais é ignorada sem olhar os valores;
  - preço numa linha sem código é erro.
- **A janela:** "Importar planilha", com o nome do arquivo.
  - As listas de mudanças e de erros mostram 20 linhas e "e mais N".
  - O botão "Aplicar N mudanças" só aparece quando algum preço muda.
  - Com erro, a janela diz "Nada foi importado." e lista o que corrigir.
- **Leitura do arquivo pela tela:** com `FileReader`, que também existe nos testes. Download com um link `download` sobre `URL.createObjectURL`.
- **Guarda de isolamento:** o roteiro das capturas do guia entra na lista, porque monta uma planilha de exemplo com o código do painel.
- **Guia:** a seção 15 ganha os dois botões e a captura `17-importar.png`.
