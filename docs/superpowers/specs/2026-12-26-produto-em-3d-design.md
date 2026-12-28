# Fase 9: produto em 3D, piloto com um cinto (desenho)

- **Data:** 26/12/2026
- **Origem:** pedido do João: "quero que cada produto do catálogo tenha uma imagem com um modelo 3D onde seja possível visualizar cada detalhe do produto", com giro de 360° e destaques que se expandem ao toque, "para apenas um produto e verificar como ficou, antes de fazer em todo o catálogo".
- **Ponto de partida:** o catálogo no ar em `https://catalogo-3yn.pages.dev`, `main` em `5164ad0`.
- **Tamanho:** piloto de um produto, por isso um desenho curto. O que foi decidido pelo agente está reunido na §11, para conferência.

## 1. Objetivo

Hoje o lojista vê o cinto em duas fotos, cada uma de um ângulo só. No piloto ele gira o **Cinto para Carpinteiro em Couro Cromo** (cinta de polipropileno, Ref. 1727) em 360°, chega perto de cada parte e toca nos destaques para ler o que cada uma faz.

Leitura do agente sobre o porquê: o lojista compra sem ter o produto na mão, e o 3D mostra o que a foto não mostra. O piloto responde a uma pergunta: **o resultado é bom o bastante para fazer nos outros produtos?**

## 2. O que o João decidiu

| Tema | Decisão |
|---|---|
| Alcance | **Um produto só**, conferido pelo João antes de qualquer outro. |
| Como fazer o modelo | **Modelar pelas fotos**, peça por peça, sem custo. Onde faltar foto, estimar. |
| O que mostrar | **Só o cinto**, com as bolsas vazias, sem ferramentas. |
| O que abre primeiro | **A foto, como hoje, com o botão "Ver em 3D".** O 3D só é baixado no toque. |
| Interação | Girar em 360°. Destaques na tela, que se expandem ao toque e mostram um texto. |

## 3. O que o lojista vê

1. **A página abre igual a hoje**, com a foto. Há dois acréscimos: o botão amarelo **"Ver em 3D"** no canto de cima, à direita da foto, e uma miniatura **"3D"** depois das fotos.
2. **No toque**, a foto continua no quadro com uma barra de progresso até o modelo ficar pronto. Depois o mesmo quadro mostra o cinto fechado, como na cintura, girando devagar até a primeira vez que o lojista mexe. O botão vira **"Voltar à foto"**.
3. **Girar e aproximar:** arrastar gira os 360° e inclina, para ver por cima e um pouco por baixo. Pinça ou roda do mouse aproxima até enxergar os rebites e o grão do couro. No celular, um arrasto que começa para cima ou para baixo **continua rolando a página**.
4. **Destaques:** seis marcadores amarelos, de A a F, presos às peças. Quando a peça está do lado de trás, o marcador dela fica quase transparente. No toque, a câmera chega perto da peça e o marcador se expande num cartão com título e texto. "Fechar", a tecla Esc ou um toque em outro destaque sai dele.
5. **A lista embaixo do quadro** traz os seis nomes e faz o mesmo que os marcadores. É ela que atende o teclado e o leitor de tela.
6. **A grade de pedido não muda.** Se o lojista mexe no item "Couro", o quadro volta para a foto do cinto de couro, como já faz hoje entre as fotos. No item "Polipropileno", o 3D continua aberto.
7. **Se o 3D não abrir** (aparelho antigo ou conexão ruim), a foto fica onde está, com um aviso curto.

```
  Ao abrir o 3D                      Depois de tocar em D
┌────────────────────────────┐     ┌────────────────────────────┐
│            [Voltar à foto] │     │            [Voltar à foto] │
│      .-""""""""""""-.      │     │     __________________     │
│     (                )     │     │    |\________________/|    │
│      '-A--B-E--C---D-'     │     │    |•                •|    │
│        ▯  ▣        ▣ F     │     │    |•                •|    │
│                            │     │    |•________________•|    │
│                            │     │ ┌────────────────────────┐ │
│                            │     │ │ D Porta-pregos       × │ │
│ Polipropileno · Ref. 1727  │     │ │ A bolsa maior, refor-  │ │
└────────────────────────────┘     │ │ çada com rebites...    │ │
 A Porta-martelo e esquadro        │ └────────────────────────┘ │
 B Porta-trena e lápis  ...        └────────────────────────────┘
 [foto 1] [foto 2] [3D]
```

## 4. Textos dos destaques

Os quatro primeiros já existem na foto de hoje, só com o título. O João revisa os textos na conferência.

| | Título | Texto | De onde vem |
|---|---|---|---|
| A | Porta-martelo e esquadro | Alça rebitada para o cabo do martelo. A régua do esquadro passa por trás, entre as duas camadas de couro. | fotos |
| B | Porta-trena e lápis | Bolsa reforçada com rebites para a trena. Na lateral, um tubo de couro guarda o lápis. | fotos |
| C | Cinta de polipropileno | Cinta reforçada, com cerca de 40 mm de largura, 2 mm de espessura e 1,2 m de comprimento. Os ilhoses de metal servem para o ajuste. | cadastro e fotos |
| D | Porta-pregos | A bolsa maior, reforçada com rebites nas laterais. Suporta mais de 1 kg. | cadastro e fotos |
| E | Fivela e passador | De ferro niquelado. O passador segura a sobra da cinta depois do ajuste. | loja e fotos |
| F | Rebites | Rebites de ferro no lugar da costura, para resistir mais ao uso no canteiro de obras. | loja |

## 5. O modelo

- **Feito por um programa do próprio projeto**, que monta cada peça com medidas e gera um arquivo `.glb` (o formato comum de 3D na web). Não usa Blender, conta nem serviço pago. Corrigir uma medida ou uma cor é mudar um número e gerar de novo.
- **Peças:** cinta com trama, ilhoses, fivela com rolete e pino, passador e ponta que sobra; porta-martelo (placa, segunda camada, alça e 6 rebites); porta-trena (caixa, abas laterais com 3 rebites cada e tubo do lápis); porta-pregos (caixa maior, abas com 4 rebites cada e os rebites de dentro). Cada bolsa pende de uma placa com dois rasgos verticais, por onde a cinta passa.
- **Proporção:** a régua é a cinta de 40 mm, que aparece em todas as fotos. As medidas das bolsas saem dela.
- **Aparência:** textura e cor do couro tiradas das fotos, grão em relevo, corte do couro mais claro, cantos arredondados, sombra nas dobras e luz suave de estúdio sobre o mesmo fundo das fotos. Fica com cara de **imagem de estúdio digital, não de fotografia**.
- **Cor do couro:** a da foto da Ref. 1727 na página, porque o tom varia entre as fotos.
- **Estimado, por falta de foto:** o fundo das três bolsas e as costas do porta-martelo.
- **Referências:** as fotos públicas da loja para o cinto de [couro cromo](https://www.realacessoriosloja.com.br/cinto-para-carpinteiro-em-couro-cromo) e para o de [couro atanado](https://www.realacessoriosloja.com.br/cinto-para-carpinteiro-em-couro-atanado), que tem a mesma construção e mostra os lados que faltam no cromo.

## 6. Onde os arquivos ficam

- **Fora de `content/`.** O painel é dono dessa pasta: "voltar para esta versão" troca `content/` inteiro e só conhece produtos, fotos e configurações. Um modelo guardado ali sumiria ou travaria a restauração.
- **Fontes** (o programa que monta, as texturas e os textos dos destaques) em `modelos/`. **Arquivos prontos** em `public/modelos/`, versionados no Git, com hash no nome e guardados pelo navegador por um ano. A Cloudflare só copia os prontos.
- **O 3D nunca derruba uma publicação do painel.** O modelo é ligado ao produto e à variante pelo id. Se a loja apagar o produto ou a variante, o botão some e o site publica normalmente.
- **Nada vem de outro site:** visualizador e modelo saem do próprio catálogo. Por isso o modelo não usa compressão Draco nem KTX2, que buscariam peças no Google.

## 7. Caminhos considerados

| | Caminho | A favor | Contra |
|---|---|---|---|
| Modelo | **Modelar pelas fotos (escolhido pelo João)** | sem custo, peças nítidas, serve de base para os outros cintos | cara de estúdio digital; partes sem foto são estimadas |
| | Escanear com o celular | é o produto de verdade | exige o cinto montado e muitas fotos; metal e polipropileno preto escaneiam mal |
| | Gerar por IA | rápido | pago; costuma inventar detalhes e borrar peças pequenas, como os rebites |
| Visualizador | **`<model-viewer>`, do Google (decisão do agente)** | giro, pinça, rolagem no celular, destaques e barra de progresso prontos; uso livre e gratuito | 235 KB a mais, baixados só no toque |
| | Escrever do zero com three.js | controle total | muito código próprio para manter |
| | Sequência de fotos em 360° | é foto real | pede dezenas de fotos por produto, gira num eixo só, e os destaques seriam marcados foto a foto |

## 8. Restrições e fora do piloto

**Restrições:** custo de R$ 0 por mês; site estático no Cloudflare Pages; `content/` não é editado à mão; nada vai para o ar sem o OK do João.

**Fora do piloto, de propósito:**

- a cinta de couro (Ref. 1690) em 3D: ela continua em foto;
- os outros produtos;
- ferramentas dentro das bolsas;
- editar os destaques do 3D pelo painel;
- o 3D na página inicial, nos cartões das listas e no PDF;
- realidade aumentada e tela cheia.

## 9. Como saber se ficou bom

**Metas**

1. Ao lado da foto da Ref. 1727, no mesmo ângulo, o modelo é reconhecido como o mesmo cinto: mesmas peças, mesma proporção, mesmo número de rebites.
2. Girar, inclinar, aproximar e abrir os seis destaques funciona no computador, no Chrome do Android e no Safari do iPhone.
3. Antes do toque, a página continua tão rápida quanto hoje (PageSpeed no celular ≥ 90 em desempenho e acessibilidade) e nada do 3D é baixado, a não ser a miniatura.
4. O modelo tem até 2 MB.

**Anti-metas (falhas mesmo que "funcione")**

- Parecer brinquedo ou plástico: pior para a marca do que não ter 3D.
- Prender a rolagem da página no celular.
- Um texto dizer algo que a loja não diz ou que a foto não mostra.

## 10. Como o João confere

1. Com o modelo pronto, o agente manda imagens dele **ao lado das fotos**, no mesmo ângulo. O trabalho segue sem esperar resposta; se o João apontar algo, o agente corrige.
2. A página completa vai para um **link de prévia** da Cloudflare, para abrir no computador e no celular sem mexer no site no ar. Enviar a branch para gerar esse link depende do OK do João.
3. **Ir para o ar** depende de outro OK.

## 11. Decisões do agente

1. O produto do piloto: é o que tem mais partes para mostrar, já tem destaques, está na página inicial e tem fotos de quase todos os lados.
2. Os destaques E e F, que não estão na foto de hoje, e os textos dos seis.
3. O botão no canto de **cima**. No de baixo ele bateria com a legenda "Polipropileno · Ref. 1727" nas telas estreitas. A legenda continua, e some enquanto um cartão está aberto.
4. O botão aparece na foto da variante do modelo, e a miniatura "3D" aparece sempre.
5. O giro automático não acontece para quem pediu menos movimento no aparelho.
6. O visualizador `<model-viewer>` e o lugar dos arquivos (§6).

**A critério de quem constrói:** divisão do código, número de triângulos, tamanho das texturas, limites da câmera, duração das animações e o texto do aviso de falha.

## 12. Dúvidas que não travam o piloto

- **Cor dos rebites (respondida):** são **pretos**, confirmado pelo João em 28/12/2026. É como estão nas fotos do couro cromo e no modelo; o "ferro niquelado" só aparece na página da loja. O texto do destaque diz só "rebites de ferro".
- **Medidas das bolsas:** as calculadas pela cinta podem sair alguns milímetros diferentes. Se o João medir largura, altura e profundidade das três, o modelo usa as medidas reais.
- **Fotos originais da câmera:** as da loja têm no máximo 2000 px. As originais deixariam o couro mais nítido de perto.

## 13. Depois do piloto

O João confere e decide se o 3D vai para os outros produtos. Para essa decisão:

- cada produto precisa do seu modelo: cadastrar um produto no painel **não** cria o 3D;
- os 12 produtos de hoje caem em 5 construções: cintos de carpinteiro (2), cintos de eletricista (2), bainhas (2), coleiras de couro (5) e coleira de polipropileno (1). Dentro de cada construção, boa parte das peças se aproveita;
- **9 dos 12 têm uma foto só** no catálogo. Para modelar esses, serão precisas mais fotos, da loja ou novas, mostrando todos os lados.
