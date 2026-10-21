# Melhorias V1 do catálogo: desenho

- **Data:** 20/10/2026
- **Origem:** a lista do João (`lista_de_melhorias_V1.md`, 12 itens), destrinchada item a item no brainstorming de 20/10/2026.
- **Ponto de partida:** o catálogo no ar em `https://catalogo-3yn.pages.dev` (`main` em `bb650d0`), feito pelo [desenho original](2026-10-01-catalogo-real-acessorios-design.md).
- **Fato novo:** a marca certa do catálogo é **Pacce Coleiras** ("PACCE / COLEIRAS & ACESSÓRIOS", slogan "Procurando fazer melhor"), e não Real Acessórios.

## 1. Os 12 itens e onde cada um entra

| # | Item da lista | Fase |
|---|---|---|
| 1 | Mudar para Pacce Coleiras (nome e logo) | **7a** (nome e logo); as cores da Pacce ficam para a **7c** |
| 2 | Destacar o "ver todos" com um botão de seta no último item | **7a** |
| 3 | Melhorar o layout do PDF | **7c** |
| 4 | Descrição mais visual (negrito, espaçamento) | **7b**, junto com o 12 |
| 5 | Mesclar os cintos: o tipo de cinta vira variante | **7b** |
| 6 | Tirar a foto do destaque da página inicial no celular | **7a** |
| 7 | Opção "cores sortidas" na grade de cores | **7b** |
| 8 | Login para clientes recorrentes | **8** |
| 9 | Preços, com categorias de clientes | **8** |
| 10 | Dados do cliente: "Comprador" vira "Contato" e exemplos dentro das caixas | **7a** |
| 11 | E-mail no cadastro definitivo do cliente | **8** |
| 12 | Descrição com formatação editável no painel | **7b**, junto com o 4 |

Ordem: 7a (pequenos e independentes, e a marca certa entra logo no ar) → 7b (muda o que cada produto tem, e o PDF novo precisa disso) → 7c (cores e PDF juntos) → 8 (a maior; o preço por REF fica por cima das variantes prontas). Um plano por fase, escrito só depois que a anterior estiver no ar.

## 2. Fase 7a: ajustes rápidos (desenho aprovado)

Plano: [2026-10-20-fase-7a-ajustes-rapidos.md](../plans/2026-10-20-fase-7a-ajustes-rapidos.md).

### 2.1 "Contato" e exemplos nas caixas (item 10)

- "Comprador" vira **"Contato"** no formulário, no erro ("Informe o nome do contato.") e na mensagem do WhatsApp ("Cidade: Chapecó/SC · Contato: Maria"). O campo guardado no navegador continua `comprador`: os pedidos já guardados seguem valendo.
- Exemplos em cinza dentro das caixas, que somem ao digitar; o rótulo continua em cima e dá o nome do campo:
  - Nome da loja: "Ex.: Agropecuária Boa Vista"
  - CNPJ: "Ex.: 12.345.678/0001-90"
  - Cidade: "Ex.: Chapecó"
  - Contato: "Ex.: Maria Souza"
  - Observações: "Ex.: prazo de entrega, transportadora, forma de pagamento"
  - A UF (lista) não tem exemplo.

### 2.2 Foto do destaque só no computador (item 6)

- Abaixo de 1024 px (o `lg`, onde a abertura vira uma coluna: celular e tablet em pé), a figura do destaque (foto, pontos A–D e legenda) some.
- O celular **nem baixa** a foto: ela vem só por uma `<source media="(min-width: 1024px)">` dentro de um `<picture>`, e o `<img>` fica com um GIF vazio.
- No computador nada muda (mesma foto, mesma prioridade de carga). A foto continua sendo a imagem do link compartilhado (Open Graph).

### 2.3 Seta "ver todos" no último cartão (item 2)

- O João escolheu a **seta redonda** (e não o cartão "ver todos" no lugar do 4º produto).
- Botão redondo de 44 px, azul-marinho com seta clara, na borda direita do último cartão da linha, na altura do meio da foto. No computador metade dele passa da borda; no celular passa 12 px (a margem da página é de 16 px e a página não pode rolar de lado).
- Leva à página da linha. Nome para leitor de tela: "Ver todos os N produtos da <linha>". O resto do cartão continua abrindo o produto.
- Só aparece quando a linha tem mais produtos do que os mostrados na página inicial (hoje, 4 de 10 e 4 de 6). O link pequeno "N produtos — ver todos →" de cima continua.

### 2.4 Marca Pacce: nome e logo (item 1)

- **Nome:** tudo o que leva o nome da loja passa a vir de `config.loja.nome` (Configurações do painel): o título das páginas ("<produto> | <loja>"), a descrição padrão para o Google, o nome do site no Open Graph, a descrição da página do pedido e o nome do link do logo ("<loja>, página inicial"). Mensagem do WhatsApp, rodapé e PDFs já liam de lá. O logo vira decorativo (`alt=""`): nenhum nome de marca fica escrito no código.
- **Contatos da Pacce:** e-mail `pacce@pacce.com.br`; telefone fixo e WhatsApp (49) 3555-2636 (os de hoje); **sem Instagram e sem Facebook**. Instagram e Facebook passam a aceitar vazio no painel; o rodapé e a contracapa do PDF escondem o que estiver vazio. O e-mail continua obrigatório.
- **Slogan:** campo novo e opcional em Configurações (`loja.slogan`; arquivos antigos sem o campo valem com ele vazio). Aparece no rodapé do site (bloco da marca) e no rodapé da contracapa do PDF ("<loja> · desde <ano> · <slogan>"). Vazio, não aparece.
- **Logo:** vem do PDF que a loja mandou (`assets/marca/logo-pacce.pdf`, vetorial; só o ícone do WhatsApp é imagem). O `npm run logos` extrai os caminhos do PDF e gera:
  - `public/marca/logo.svg`: o oval com PACCE, para os cabeçalhos do site e do painel e para o ícone (favicon e ícone do iPhone, o oval num quadrado creme);
  - `public/marca/logo-completo.svg`: o oval com "COLEIRAS & ACESSÓRIOS" em azul, para a entrada do painel (fundo claro);
  - `public/marca/logo-completo-clara.svg`: o mesmo com o subtítulo creme, para a capa do PDF (marinho).
  - O telefone e o slogan do PDF não entram no logo (o slogan vem de Configurações, em texto).
- **Cabeçalho do site:** o oval tem até 44 px de altura (48 no `sm`); no celular estreito ele encolhe sem deformar para caber ao lado dos botões, que crescem quando o pedido tem itens. O link do logo continua com 44 px de altura. **Cabeçalho do painel:** 24 px de altura no celular (para "Nada para publicar", Publicar e Sair caberem numa linha em 390 px) e 40 px do `sm` em diante.
- **Cores:** ficam como estão (azul-marinho e caramelo) até a 7c.
- **Depois da publicação**, o João troca em Configurações: nome "Pacce Coleiras", e-mail `pacce@pacce.com.br`, Instagram e Facebook vazios, slogan "Procurando fazer melhor", e confere fundação (1988) e endereço.
- Documentação: README, `docs/operacao.md` (de onde vêm o nome e o logo; exemplos com `pacce-catalogo` e `catalogo.pacce.com.br`) e o guia do painel (redes opcionais e slogan), com as capturas do painel refeitas.

## 3. Fase 7b: variantes, cores sortidas e descrição (desenho aprovado)

Plano: [2026-10-21-fase-7b-variantes-sortidas-descricao.md](../plans/2026-10-21-fase-7b-variantes-sortidas-descricao.md).

### 3.1 Variantes de cinta (item 5)

- Regra do João: o tipo de couro separa os produtos; o tipo de cinta é variante do mesmo produto. **Os 8 cintos viram 4 produtos:**

  | Produto | Variantes (eixo "Cinta", cada uma com a sua REF) |
  |---|---|
  | Carpinteiro em couro cromo | Polipropileno (1727) · Couro (1690) |
  | Carpinteiro em couro atanado | Polipropileno (105) · Couro (1547) |
  | Eletricista em couro atanado | Polipropileno com fivela (894) · Couro (1548) · Polipropileno com fecho, cor pinhão (1549) |
  | Eletricista em couro cromo (1691) | fica como está, sem variante |

- A variante é um valor do eixo principal da grade com REF própria (a grade de hoje já aceita isso, como os tamanhos da coleira de polipropileno).
- Exibição: com até 3 valores ou REFs, lista com " · " ("Cinta: Polipropileno · Couro", "REFS. 1727 · 1690"); com mais de 3, a faixa de hoje ("Nº 02 a Nº 13", "REFS. 1593–1782").
- Foto por variante: no painel, cada foto pode ser ligada a uma variante ("Esta foto mostra: Couro"). A galeria escreve na foto o nome e a REF da variante; mexer na quantidade de uma variante leva a galeria para a foto dela; quem chega pela busca (`?ref=`) abre na foto certa; na grade, cada variante mostra a miniatura da sua foto.
- Endereços: os 3 produtos mesclados ganham endereços limpos (ex.: `/p/cinto-para-carpinteiro-couro-cromo`) e os 7 antigos redirecionam (`_redirects`); o destaque da página inicial é atualizado.
- **A mesclagem é feita por um script na branch** (exceção combinada à regra "o `content/` é do painel": não publicar pelo painel durante a execução), que junta grade, REFs, fotos com os pontos e a ligação foto–variante e apaga os produtos absorvidos. Depois o João revisa no painel os textos (nome, ficha, descrição; por exemplo, a ficha da REF 1547 diz "Couro: Cromo").
- No PDF, o produto mesclado sai com a tabela "Cinta / REF"; as fotos das variantes no PDF entram com o layout novo (7c).

### 3.2 Cores sortidas (item 7)

- **Automática em todo produto com grade de cores** (o João recusou a caixa por produto): um valor "Sortidas" no fim do eixo de cor, criado pelo código e não gravado no conteúdo.
- Computador: última coluna da planilha, com amostra listrada das cores do produto; celular: última seção da sanfona.
- Disponível num tamanho quando pelo menos uma cor desse tamanho estiver disponível; senão, hachurada.
- WhatsApp: "Nº 05 (Ref. 1596): Preto 10 · Sortidas 20". Card, página do produto e PDF: a lista de cores termina com "ou sortidas".
- O id `sortidas` fica reservado: o painel não cria uma cor com esse nome.

### 3.3 Descrição formatada (itens 4 e 12)

- **Estilos fixos** (sem fonte ou tamanho livres): negrito `**texto**`, itálico `*texto*`, subtítulo (linha começando com `## `) e lista (linhas começando com `- `), no mesmo campo `descricao`; linha em branco separa parágrafos, como hoje. O texto nunca vira HTML.
- Painel: **caixa de texto com botões** B, I, Subtítulo e Lista (selecionar e clicar; clicar de novo tira) e, logo abaixo, "Como vai ficar no site"; a pré-visualização do produto também formata. Sem editor visual e sem dependência nova.
- Site: subtítulos no estilo dos títulos do site (maiúsculas, azul-marinho), listas com marcador e espaço entre os itens, negrito em tinta escura, mais respiro entre as seções e linhas de no máximo uns 70 caracteres.
- O resumo (cards e PDF) continua texto simples; onde o site usa o começo da descrição (a descrição para o Google, sem resumo), as marcas são tiradas.
- **Conversão automática** das descrições de hoje no mesmo script da mesclagem: linha terminada em ":" vira subtítulo e as linhas logo abaixo viram lista (12 das 16 descrições têm esse padrão; a heurística não é perfeita, por exemplo "cão.Características:" na REF 12). O João revisa no painel.

### 3.4 Detalhes decididos no plano (21/10/2026)

- **Sortidas** só aparece quando o eixo tem duas cores ou mais (com uma, não há o que sortir). "Preencher linha" não preenche as Sortidas: elas são a alternativa às cores, não mais uma cor.
- **Legenda na foto** no formato da busca: "Couro · Ref. 1690" (em maiúsculas pelo estilo). A tabela de um eixo sem medida nenhuma, como a da cinta, se chama "Referências".
- **Grade com miniaturas no celular:** o nome da variante fica com pelo menos 8rem, e os botões descem para a linha de baixo quando não cabem.
- **O produto mesclado** leva o resumo, a descrição e a ficha da primeira variante (a ficha sem o item "Cinta"), a menor ordem e os marcadores "a revisar" dos absorvidos, mais "ficha".
- **Conversão:** linha terminada em ":" com até 40 caracteres vira subtítulo; a mais longa fica como a frase que apresenta a lista. As linhas abaixo viram lista quando são duas ou mais, e o ";" do fim sai.
- **Pedido guardado no navegador com um cinto antigo:** sai do pedido com o aviso de sempre ("saiu do catálogo"), sem migração para o produto novo.
- **Cópia fixa dos testes:** as REFs 15491 e 16911 ficam 1549 e 1691, como no catálogo, para a mescla rodar nela também.

## 4. Fase 7c: cores da Pacce e PDF novo (entendimento; falta o desenho visual)

- Cores: o site e o PDF passam para o amarelo (`#FFEC17`) e o azul (`#3E4095`) do logo. O amarelo não serve para texto sobre fundo claro: a paleta tem de ser redesenhada e a leitura conferida em todas as telas.
- PDF: usado **na tela** (celular, pelo WhatsApp; computador; visita de representante); o impresso não importa. No PDF de hoje, **tudo ficou pouco visível**: ficha técnica, tabela de tamanhos e medidas, REF e cores, e a foto (um terço da largura); cada produto ocupa meia página e usa só pouco mais da metade dela.
- Rumo: letra e foto bem maiores, menos produtos por página e as fotos das variantes com legenda. O desenho sai com imagens de comparação, antes do plano.

## 5. Fase 8: área do cliente (entendimento; falta a spec própria)

- **Com login**, o cliente recorrente vê os preços da sua categoria, tem os dados já preenchidos em qualquer aparelho e vê o histórico, podendo repetir um pedido. O catálogo continua público.
- **Sem login não há preço**: o catálogo e o PDF ficam como hoje, com "Entre para ver os preços"; o pedido sem login segue pelo WhatsApp.
- **Preço por REF** (cada tamanho ou variante com o seu), com uma **tabela própria por categoria** (não um desconto percentual).
- **Cadastro:** o cliente pede o cadastro definitivo, **com e-mail** (item 11); a loja aprova no painel e escolhe a categoria; um e-mail avisa o cliente. Ninguém vê preço sem a aprovação.
- **R$ 0 por mês continua obrigatório:** banco de clientes no plano gratuito da Cloudflare e e-mail com cota gratuita.
- Em aberto para a spec da fase: quantas e quais categorias, login por senha ou por link no e-mail, o que acontece com o pedido de quem está logado (WhatsApp e histórico), como digitar os preços no painel e os cuidados com dados pessoais (LGPD).

## 6. Registrado para depois

- Domínio próprio: a loja tem o domínio `pacce.com.br`; o catálogo pode ir para algo como `catalogo.pacce.com.br` (`docs/operacao.md`, seção 6), com a regra de Rate Limiting do WAF.
- O e-mail na contracapa do PDF não entrou na 7a (não estava no desenho aprovado).
