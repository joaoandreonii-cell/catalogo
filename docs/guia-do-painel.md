# Guia do painel do catálogo

O painel é onde a loja cuida do catálogo: produtos, fotos, grades, linhas, cores e os dados de contato. Tudo o que você muda fica num **rascunho** até você clicar em **Publicar**. Aí o site e os PDFs se atualizam sozinhos em alguns minutos.

As imagens deste guia usam um produto de exemplo ("Guia de exemplo"), que não existe no catálogo.

## 1. Entrar

Abra o endereço do painel (o site com `/admin` no fim) e digite a senha.

![A tela de entrada do painel, com o campo de senha](guia-do-painel/01-entrar.png)

- Errou a senha? Aparece "Senha incorreta". Depois de 5 tentativas erradas, o painel pede para esperar alguns minutos.
- Você continua dentro por 7 dias, mesmo fechando o navegador. Para sair, use **Sair** no alto da tela.

## 2. A lista de produtos

A primeira tela mostra todos os produtos, separados por linha e categoria.

![A lista de produtos, com busca, filtros e os botões de cada produto](guia-do-painel/02-produtos.png)

- **Buscar:** por nome, REF ou algo da ficha técnica.
- **Ativo:** desligado, o produto some do site e dos PDFs, mas continua guardado aqui.
- **↑ e ↓:** mudam a ordem do produto dentro da categoria (é a ordem do site e do PDF).
- **Duplicar:** cria uma cópia desligada, boa para cadastrar um produto parecido.
- **Excluir:** pede confirmação e diz quais fotos saem junto.
- **A revisar:** marca o que ainda precisa ser conferido (aparece só aqui, nunca no site).

## 3. Cadastrar um produto

Clique em **Novo produto**, escreva o nome e escolha a linha e a categoria.

![A janela de produto novo, com nome, linha e categoria](guia-do-painel/03-novo-produto.png)

Depois, preencha os dados básicos. O **resumo** aparece nos cartões do site e no PDF (até 180 caracteres); a **descrição** aparece na página do produto. A descrição é **obrigatória**: sem ela o produto não pode ser publicado. O resumo pode ficar em branco.

Na descrição, deixe uma linha em branco entre os parágrafos e use os botões para formatar: selecione o texto e clique em **B** (negrito), **I** (itálico), **Subtítulo** (a linha vira um título, como "Cuidados") ou **Lista** (cada linha vira um item). Clique de novo para tirar. Logo abaixo da caixa, **Como vai ficar no site** mostra o resultado. Os botões só escrevem marcas no texto (`**negrito**`, `*itálico*`, `## ` no começo do subtítulo e `- ` no começo de cada item da lista), e dá para escrevê-las à mão também.

![A seção Básico do editor, com nome, linha, categoria, REF, resumo e descrição](guia-do-painel/04-dados-basicos.png)

No PDF, cada produto tem uma página só dele. Os contadores ao lado dos campos ("15/90") avisam quando um texto pode fazer o produto ocupar 2 páginas, e a seção **PDF**, no fim do produto, lista os avisos. É só um aviso: dá para publicar mesmo assim, e o que não couber continua na página seguinte do PDF.

## 4. Fotos

Clique em **Escolher fotos** (ou, no celular, **Tirar foto**). O painel diminui as fotos sozinho antes de guardá-las.

![A seção de fotos, com a foto nova, o texto alternativo e os botões de ordem](guia-do-painel/05-fotos.png)

- A **primeira foto é a capa** (a do cartão e do PDF). Use ↑ e ↓ para mudar a ordem.
- O **texto alternativo** descreve a foto para quem não consegue vê-la. É obrigatório.
- Fotos de até 25 MB. Foto do iPhone em HEIC que o navegador não abre: exporte como JPG e envie de novo.
- Uma foto nova fica marcada como "Nova, ainda não publicada" até você publicar. Logo depois de publicar, ela aparece como "Processando" por alguns minutos, e volta sozinha quando aparece **No ar ✓**.
- Num produto com grade, cada foto tem **A foto 1 mostra**: escolha a variante que a foto mostra (por exemplo, *Couro*). O site escreve o nome e a REF da variante na foto, mostra a miniatura dela na linha da grade e vai para essa foto quando o lojista mexe na quantidade da variante. **O produto todo** é a foto que vale para todas. Se o valor sair da grade, a foto volta a ser do produto todo.

## 5. Pontos de anatomia

Os pontos explicam detalhes do produto sobre a foto (até 6 por foto). Abra **Pontos de anatomia**, toque na foto onde quer o ponto e escreva a legenda.

![O editor de pontos, com um ponto A sobre a foto e a legenda "Costura dupla"](guia-do-painel/06-pontos.png)

Para mudar um ponto de lugar, arraste-o, use as setas do teclado com ele selecionado, ou mude os números de posição.

**Os produtos em 3D.** O Cinto para Carpinteiro em Couro Cromo (no item *Polipropileno*), a Coleira de Couro - Cromo (no *Nº 04*), a Coleira de Couro - Atanado (no *Nº 10*), a Coleira de Couro Cromo com Destorcedor, a de Couro Natural Atanado com Destorcedor, a de Couro Dupla com Destorcedor (as três no *Nº 13*) e a Coleira Dupla de Polipropileno (também no *Nº 13*, em preto) têm também um modelo em 3D, que o lojista abre pelo botão **Ver em 3D**, sobre a foto. O 3D não se edita no painel nem aparece em **Ver como vai ficar**: para mudar um texto ou uma medida dele, fale com quem cuida do site. Se você excluir o produto ou tirar o item da grade, o 3D some, e o resto da página continua igual. O botão aparece na foto desse item e nas fotos que não dizem de que item são. Na foto ligada a outro item, o lojista abre o 3D pela miniatura. Quando trocar a foto da cinta de polipropileno, escolha em **A foto 1 mostra** o item *Polipropileno*: assim a foto leva a legenda certa, e a grade de pedido leva a ela.

## 6. Ficha técnica

Pares de rótulo e valor, como "Material: Couro". Use **Adicionar item**, e ↑ e ↓ para a ordem.

![A ficha técnica com dois itens: Material e Comprimento](guia-do-painel/07-ficha.png)

## 7. Grade

A grade é a tabela que o lojista preenche com as quantidades.

![A grade com um eixo "Tamanho" e os valores P, M e G](guia-do-painel/08-grade.png)

1. **Forma:** *Sem variação* (o lojista só escolhe a quantidade), *Um eixo* (por exemplo, só os tamanhos) ou *Dois eixos* (por exemplo, tamanho × cor).
2. **Eixo principal:** dê o nome (por exemplo, "Tamanho") e crie os valores. **Colar lista** cria vários de uma vez: escreva "P, M, G" e clique em **Criar valores da lista**. Cada valor pode ter medida e REF própria. É assim também com as variantes de um mesmo produto, como a cinta dos cintos: eixo "Cinta", com os valores Polipropileno e Couro, cada um com a sua REF.
3. **Eixo secundário:** quando é de cor, marque as cores da paleta.
4. **Combinações que não existem:** clique numa combinação para dizer que ela não é fabricada (por exemplo, Nº 02 em lilás).

Em todo produto com duas cores ou mais, o site põe sozinho a opção **Sortidas** no fim das cores, para o lojista pedir sem escolher a cor (no WhatsApp chega "Nº 05 (Ref. 1596): Preto 10 · Sortidas 20"). Ela não aparece aqui no painel e não precisa ser cadastrada.

## 8. Ver como vai ficar

No computador, a pré-visualização fica ao lado do editor e acompanha o que você digita. No celular, use **Ver como vai ficar**.

![A pré-visualização do cartão do produto](guia-do-painel/09-previa.png)

## 9. Publicar

O alto da tela diz quantas alterações estão no rascunho. Quando terminar, clique em **Publicar**: a janela mostra o que vai e se falta corrigir algo.

![A janela de publicar, com a lista do que muda](guia-do-painel/10-publicar.png)

Clique em **Publicar agora**. Em alguns minutos aparece **No ar ✓**: o site e os PDFs já têm as alterações.

![A mensagem "No ar ✓ (site e PDFs atualizados)"](guia-do-painel/11-no-ar.png)

- Pode fechar a janela e seguir trabalhando enquanto o site atualiza: o andamento aparece no botão do alto da tela.
- **O rascunho fica neste navegador.** Outro computador ou o celular não veem o que você não publicou. Não limpe os dados do navegador antes de publicar.
- Junte as alterações e publique de uma vez: cada publicação atualiza o site inteiro.

### Se o "Publicar agora" não deixa clicar

O botão fica desabilitado em três casos:

- **Falta corrigir algo.** A janela mostra um quadro vermelho, **Corrija antes de publicar**, com uma linha para cada problema. Clique no nome do item para ir direto ao campo. Num produto novo, o que mais falta:
  - a **descrição** (é obrigatória);
  - pelo menos uma **foto**, com o **texto alternativo** preenchido;
  - o **nome**, a **linha** e a **categoria**;
  - na **grade**, quando há eixo: o nome do eixo e pelo menos um valor (se não quer variação, escolha *Sem variação*);
  - na **ficha técnica**, nenhum item com o rótulo ou o valor em branco (preencha ou remova o item).
- **Conflito.** A janela diz que há itens que mudaram no catálogo publicado: resolva antes (seção 12).
- **Nada para publicar.** O título da janela diz "Publicar 0 alterações": o rascunho é igual ao que já está no ar.

### Onde o produto aparece no site

Um produto novo entra no **fim** da lista da sua linha e categoria. A página inicial mostra só os **4 primeiros** produtos de cada linha; os outros ficam na página da linha ("ver todos"). Para um produto novo aparecer na página inicial, suba-o com **↑** na lista de produtos até ficar entre os 4 primeiros. Depois do **No ar ✓**, recarregue o site (Ctrl+F5) e abra sempre o endereço principal do site, e não um link guardado de uma versão antiga.

## 10. Voltar uma versão

Em **Histórico** estão as últimas 20 publicações.

![O histórico, com "Desfazer a última publicação" e "Voltar para esta versão"](guia-do-painel/12-historico.png)

- **Desfazer a última publicação:** volta o catálogo para como estava antes dela.
- **Voltar para esta versão:** volta o catálogo para uma publicação mais antiga.

As duas pedem confirmação e só funcionam sem rascunho pendente: publique ou descarte o rascunho antes.

## 11. Linhas, cores e configurações

- **Linhas e categorias:** o texto de abertura e a foto de cada linha, a ordem e as categorias. Uma categoria só sai quando está vazia.
- **Cores:** a paleta das grades. Uma cor em uso não sai: a tela mostra onde ela está. O nome **Sortidas** é reservado: o site já oferece as sortidas sozinho.
- **Configurações:** o **WhatsApp que recebe os pedidos**, telefone, e-mail, endereço, redes sociais (Instagram e Facebook podem ficar vazios: o que estiver vazio não aparece), o slogan (no rodapé do site e na contracapa do PDF), a razão social e o CNPJ da loja (na Política de Privacidade do site, como a empresa que cuida dos dados dos clientes), os textos da página inicial e o produto em destaque.

## 12. Se aparecer um conflito

Se alguém publicou o mesmo produto depois de você começar o rascunho, o painel mostra o item em conflito.

![O aviso de conflito com as opções de manter a sua versão ou descartar as suas alterações](guia-do-painel/13-conflito.png)

- **Manter a minha versão:** a sua alteração vale.
- **Descartar minhas alterações neste item:** fica o que a outra publicação fez.

## 13. Mensagens e o que fazer

| Mensagem | O que fazer |
|---|---|
| "Sem conexão com o servidor. Confira a internet e tente de novo." | Confira a internet e use **Tentar de novo**. O rascunho continua guardado. |
| "Este navegador não permite guardar o rascunho" | O navegador está em janela anônima ou bloqueando dados: publique antes de fechar a página, ou use uma janela normal. |
| "A publicação não entrou no ar" | O site continua na versão anterior. Avise quem cuida do site. |
| "A conexão com o GitHub expirou" | Avise quem cuida do site: é uma renovação anual. |
| O painel pede a senha no meio do trabalho | A sessão terminou. Entre de novo: o rascunho continua lá. |

## 14. No celular

O painel funciona no celular: o menu fica embaixo, e a pré-visualização abre pelo botão **Ver como vai ficar**.

![O editor de produto no celular, com o menu embaixo](guia-do-painel/14-celular.png)

## 15. Preços

Cada tamanho ou variante tem um preço em cada categoria, **Lojista** e **Atacado**. Os preços nunca aparecem no site público nem no PDF: só o cliente que entrou (seção 16) vê os da categoria dele, na página do produto, no pedido e na mensagem do WhatsApp. Um tamanho sem preço aparece como "sob consulta".

![A tela Preços, com a busca, o filtro "Só sem preço", o botão de reajuste e um preço mudado, realçado, com o publicado riscado embaixo](guia-do-painel/15-precos.png)

- **Digitar:** escreva o valor (por exemplo, 7,80) e saia do campo ou tecle Enter. O preço mudado fica realçado, com o publicado riscado embaixo, até você publicar. Campo vazio tira o preço.
- **Colar do Excel:** copie uma coluna de preços e cole no campo do primeiro tamanho. Os campos de baixo são preenchidos na ordem da lista que está na tela (com uma busca, só a lista filtrada). Se alguma linha não for um preço, nada é colado.
- **Só sem preço:** mostra só os itens que estão sem preço em alguma categoria.
- **Reajustar preços…:** muda todos os preços de uma vez por um percentual (8 para subir 8%, −5 para baixar 5%). Escolha as categorias, confira o exemplo e clique em **Aplicar reajuste**. O valor é arredondado para o centavo, e os itens sem preço continuam sem preço.

![A janela Reajustar preços, com as duas categorias marcadas, 8% e o exemplo de um preço antes e depois](guia-do-painel/16-reajuste.png)

- **Baixar planilha (Excel):** baixa um arquivo com todos os preços, um tamanho por linha. Abra no Excel e mude os preços nas colunas Lojista e Atacado: à mão, com fórmulas ou colando de outra planilha. Não mexa na coluna **Código**: é ela que diz de qual tamanho é cada preço.
- **Importar planilha…:** escolha a planilha mudada (.xlsx, ou .csv se você salvou assim). Antes de mudar qualquer coisa, a janela mostra quais preços mudam (antes → depois) e quantos ficam iguais. Se algum valor não for um preço, nada é importado, e a janela diz a linha e a coluna para corrigir no Excel. Célula vazia tira o preço; um tamanho que não está na planilha fica como está. Clique em **Aplicar** e depois em **Publicar**.

![A janela Importar planilha, com três preços que mudam, os que ficam iguais e o aviso de uma linha ignorada](guia-do-painel/17-importar.png)

- **Atacado maior que o Lojista:** se um tamanho fica com o preço de Atacado maior que o de Lojista (quase sempre é engano de digitação), a tela avisa no alto, com os nomes dos primeiros, e marca a linha do tamanho. É só um aviso: dá para publicar do mesmo jeito, porque às vezes é de propósito. A janela do **Publicar** repete o aviso, em **Atenção (não impede de publicar)**, sempre que você publica uma mudança de preços. Preços iguais não avisam, e um tamanho sem um dos dois preços também não.

![A tela Preços com o aviso no alto e a linha do Nº 03 marcada, porque o Atacado (9,50) ficou maior que o Lojista (8,90)](guia-do-painel/20-atacado-maior.png)

- **Descartar alterações dos preços:** volta todos os preços aos publicados.
- Os preços são publicados com o botão **Publicar**, como os produtos, e ficam no **Histórico** (dá para desfazer). Eles chegam ao cliente junto com a publicação: quando aparecer **No ar ✓**, o cliente que abrir ou recarregar a página já vê os valores novos. Excluir um produto, ou um tamanho, tira o preço dele na mesma publicação.

## 16. Clientes

Os clientes que vão ver os preços no site ficam na tela **Clientes**. Tudo o que você faz nela vale na hora, sem **Publicar**: os clientes ficam num banco de dados à parte, e não no catálogo. Por isso eles também não aparecem no **Histórico**.

![A tela Clientes, com um pedido de cadastro aguardando aprovação, o aviso de CNPJ já cadastrado e a lista dos clientes, com o último pedido de quem já mandou](guia-do-painel/18-clientes.png)

- **Aguardando aprovação:** os pedidos de cadastro que chegam pelo site, com todos os dados. O número ao lado de **Clientes**, no menu, diz quantos esperam.
  - **Aprovar como Lojista** ou **Aprovar como Atacado** libera o cliente na categoria escolhida. Ele recebe um e-mail com o link para entrar.
  - **Corrigir dados** abre a ficha para arrumar algo antes de aprovar.
  - **Recusar…** apaga o pedido e manda um e-mail curto dizendo que o cadastro não foi aprovado, com o WhatsApp da loja.
  - **CNPJ já cadastrado em…** avisa que outro cliente tem o mesmo CNPJ. Pode ser outra pessoa da mesma empresa, com outro e-mail: confira antes de aprovar.
- **+ Novo cliente:** cadastra quem já compra hoje, sem esperar o pedido. Preencha os dados, escolha a categoria e clique em **Cadastrar cliente**. O cliente já entra aprovado e recebe um e-mail de boas-vindas. No site, ele entra só com o e-mail, sem senha.
- **Buscar:** acha o cliente pelo nome, pelo e-mail ou pelo CNPJ (com ou sem pontuação).
- **Último pedido:** cada cliente da lista mostra o número e a data do último pedido que mandou pelo site, ou "Sem pedidos". Não há uma tela de pedidos: o pedido de verdade chega pelo WhatsApp, e o site guarda só uma cópia para o próprio cliente ver em **Seus pedidos**. Na ficha, a linha **Pedidos** diz quantos ele já mandou. Só o botão **Enviar pelo WhatsApp** do site guarda a cópia: quem usa **Copiar pedido** e cola a mensagem à mão no WhatsApp não aparece aqui, e quem toca em **Enviar pelo WhatsApp** já tem o pedido guardado mesmo que depois responda "Não, manter".
- **Ficha do cliente:** clique no nome na lista. Dá para corrigir todos os dados, inclusive o e-mail e o CNPJ, e mudar a categoria. O cliente vê só os preços da categoria dele, sem saber que existem outras.

![A ficha de um cliente, com os dados, a quantidade de pedidos, a categoria de preço e os botões Bloquear acesso e Excluir cliente](guia-do-painel/19-ficha-do-cliente.png)

- **Bloquear acesso:** o cliente não entra mais no site, e quem estava dentro sai na hora. Os dados ficam guardados, e **Desbloquear acesso** devolve tudo como estava.
- **Excluir cliente…:** apaga o cadastro na hora, sem como desfazer. Os pedidos que o cliente mandou pelo site somem junto, e o número deles não volta a ser usado.
- **Se o e-mail não sair** (limite do dia ou serviço fora do ar), a ação vale do mesmo jeito, e a tela avisa: "O e-mail não foi enviado; avise o cliente pelo WhatsApp."
- **Mudar a categoria** vale na próxima vez que o cliente abrir o pedido ou recarregar a página. **Bloquear** tira os preços na próxima vez que o cliente abrir o pedido ou recarregar a página (o acesso ao site acaba na hora).
- **Antes de a área do cliente entrar no ar no site,** os clientes ainda não conseguem entrar. Dá para cadastrar e organizar a lista antes. Os e-mails levam o cliente à página `/entrar`, que só existe no site com a área do cliente: por isso o Resend só se liga depois dela (seção 11.2 da Operação). Enquanto os e-mails não estiverem ligados, a tela também avisa isso.
