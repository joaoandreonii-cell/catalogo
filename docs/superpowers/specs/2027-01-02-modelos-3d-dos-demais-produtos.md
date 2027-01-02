# Modelos 3D dos demais produtos

- **Data:** 02/01/2027
- **Origem:** pedido do João: "faça modelos 3D para os demais produtos do catálogo, comece por aqueles que estão mais fáceis/adequados para se fazer o modelo, após finalizar o primeiro, me avise para eu dar uma olhada".
- **Ponto de partida:** o piloto do cinto (`2026-12-26-produto-em-3d-design.md`), no ar. Continua valendo tudo o que o João decidiu lá: modelar pelas fotos, sem custo, com cara de estúdio digital, estimando onde falta foto; só o produto; a foto abre primeiro.

## 1. A ordem

Do mais fácil para o mais difícil. Cada construção aproveita as peças da anterior.

| | Produto | O que muda |
|---|---|---|
| 1 | **Coleira de Couro - Cromo**, Nº 04 | a base: tira, fivela com rolete, passador, meia argola, rebites. **Feita.** |
| 2 | **Coleira de Couro - Atanado**, Nº 10 | as mesmas peças, maiores, em outro couro. **Feita.** |
| 3 | Coleiras com destorcedor: cromo, atanado e dupla | entra o destorcedor; a dupla tem duas camadas |
| 4 | Coleira Dupla de Polipropileno | a trama da cinta já existe no piloto |
| 5 | Bainhas para facão: normal e esquerda | uma é o espelho da outra |
| 6 | Cinto para Carpinteiro em Couro Atanado | as peças do piloto, em outro couro |
| 7 | Cintos para Eletricista: cromo e atanado | bolsas novas |
| 8 | Guia + Peitoral: dupla mista e regulável | as mais difíceis: fita solta e várias partes |

O primeiro é a coleira cromo Nº 04 porque tem poucas peças e as melhores fotos: a mesma unidade aparece fechada, aberta e de perto.

## 2. Como as coleiras foram feitas

**Cromo, Nº 04:**

- **Escala:** o comprimento do cadastro (34 cm, da dobra da fivela à ponta) dá a medida da foto da coleira aberta. Dela saem a largura, os 7 furos, os 3 rebites, a ponta e o número gravado.
- **Forma fechada e ferragens:** as medidas foram ajustadas até o modelo cair em cima da foto de capa.
- **Estimado, por falta de foto:** a espessura do couro (2,4 mm). O lado de dentro dos rebites segue a foto de trás da coleira atanado: uma argolinha com o furo escuro.

**Atanado, Nº 10:**

- **Medidas:** saíram de três fotos ajustadas ao mesmo tempo (a capa, a de trás e a do Nº 10), com o comprimento do cadastro (62 cm) como escala: 27,6 mm de largura, 6 furos, 5 rebites. A curva do couro é a da capa.
- **Estampa:** quadradinhos de 2,2 × 0,9 mm, medidos na capa e desenhados por conta, sem nada da foto.
- **Número:** na foto, o 10 foi batido duas vezes e saiu borrado. No modelo ele está limpo.
- **Estimado:** a espessura do couro (2,6 mm).

## 3. Textos dos destaques

Só dizem o que o cadastro ou as fotos dizem. Os da atanado mudam nas letras A, E e F.

| | Título | Texto | De onde vem |
|---|---|---|---|
| A | Couro cromo | Couro legítimo curtido em cromo, resistente e maleável, tingido em tom marrom avermelhado. | cadastro |
| A, atanado | Couro atanado | Curtido em tanino, na cor natural, com o lado de fora estampado em quadradinhos. | cadastro e fotos |
| B | Fivela | De ferro niquelado, com rolete. O pino entra num dos furos e trava o ajuste. | cadastro e fotos |
| C | Meia argola | De ferro niquelado, presa por rebites entre as duas camadas de couro. É onde se prende a guia. | cadastro e fotos |
| D | Passador | De ferro niquelado. Segura a ponta da coleira depois do ajuste. | cadastro e fotos |
| E | Furos de ajuste | Sete furos no Nº 04, para acertar a coleira ao pescoço. | fotos |
| E, atanado | Furos de ajuste | Seis furos no Nº 10, para acertar a coleira ao pescoço. | fotos |
| F | Número do tamanho | Gravado na ponta da coleira. Este é o Nº 04, com 34 cm. | cadastro e fotos |
| F, atanado | Número do tamanho | Gravado na ponta da coleira. Este é o Nº 10, com 62 cm. | cadastro e fotos |

## 4. Decisões do agente

1. **Um tamanho por produto,** e a legenda do 3D diz qual. Na cromo é o Nº 04, e na atanado, o Nº 10, que é o da capa (o Nº 04 dela não tem foto). De um tamanho para outro, as ferragens e a quantidade de rebites mudam.
2. **O botão "Ver em 3D" também aparece na foto que não diz de que item é.** A capa da coleira não está ligada a um tamanho; pela regra do piloto, o botão não apareceria nela. Na foto de outro tamanho ele continua escondido, e a miniatura "3D" aparece sempre.
3. **O limite do zoom acompanha o tamanho da peça.** O do piloto era fixo, na medida do cinto, e deixaria a coleira longe demais.
4. **As peças comuns saíram do cinto** para `modelos/comum/` (contorno fechado, montagem do arquivo, destaques). O arquivo do cinto foi gerado de novo, com uma correção: uma fresta fina na emenda do arame da fivela.
5. **O rolete da fivela aperta o couro para dentro** quando a volta do pescoço é mais aberta que a fivela. Sem isso, na atanado o couro atravessava o metal.
6. **O metal na sombra tem um mínimo de luz:** antes, o pé da meia argola ficava preto.
