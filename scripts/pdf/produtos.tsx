import { Image, Text, View } from '@react-pdf/renderer';
import type { ItemFicha } from '../../src/lib/conteudo/esquemas';
import type { DocumentoPdf, PaginaPdf } from '../../src/lib/pdf/documento';
import { LINHAS_DE_UM_BLOCO, type EixoPdf, type ProdutoPdf, type TabelaMedidasPdf } from '../../src/lib/pdf/produto';
import { CORES_PDF as C } from '../../src/lib/pdf/tokens';
import { plural } from '../../src/lib/texto/plural';
import { e, FOTO, mm, T, VAO } from './estilos';
import { srcDaFoto, type RecursosPdf } from './fotos-pdf';
import { Etiqueta, Folha } from './moldura';

/** Acima disso o nome usa a letra menor, para caber em 2 ou 3 linhas. */
const NOME_LONGO = 48;

function QuadroFoto({ src, tamanho }: { src: string; tamanho: number }) {
  return (
    <View style={[e.quadroFoto, { width: tamanho, height: tamanho }]}>
      <Image src={src} style={e.foto} />
    </View>
  );
}

/** Ficha técnica: o rótulo pequeno em cima e o valor grande embaixo (a coluna é estreita para os dois lado a lado). */
function Ficha({ itens }: { itens: ItemFicha[] }) {
  if (itens.length === 0) return null;
  return (
    <View style={e.secao}>
      <Text style={e.tituloSecao}>Ficha técnica</Text>
      {itens.map((item, i) => (
        <View key={i} wrap={false} style={e.fichaItem}>
          <Text style={e.rotulo}>{item.rotulo}</Text>
          <Text style={e.fichaValor}>{item.valor}</Text>
        </View>
      ))}
    </View>
  );
}

/** Cores em duas colunas, com a amostra e o nome; as Sortidas fecham a lista com uma amostra listrada das primeiras cores. */
function Cores({ eixo }: { eixo: EixoPdf }) {
  const listras = eixo.valores.slice(0, 4).map((v) => v.hex ?? C.fundoFoto);
  return (
    <View style={[e.secao, { marginTop: mm(4) }]}>
      <Text style={e.tituloSecao}>{eixo.nome}</Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginTop: mm(1) }}>
        {eixo.valores.map((v, i) => (
          <View key={i} style={e.amostraLinha}>
            <View style={[e.amostra, { backgroundColor: v.hex ?? C.fundoFoto }]} />
            <Text style={e.amostraNome}>{v.rotulo}</Text>
          </View>
        ))}
        {eixo.sortidas ? (
          <View style={e.amostraLinha}>
            <View style={[e.amostra, { flexDirection: 'row' }]}>
              {listras.map((cor, i) => (
                <View key={i} style={{ flex: 1, backgroundColor: cor }} />
              ))}
            </View>
            <Text style={[e.amostraNome, { fontWeight: 600 }]}>Sortidas</Text>
          </View>
        ) : null}
      </View>
    </View>
  );
}

/** Eixo de texto sem tabela (sem REF nem medida, como o tamanho do facão): os valores em caixinhas. */
function Valores({ eixo }: { eixo: EixoPdf }) {
  return (
    <View style={[e.secao, { marginTop: mm(5) }]}>
      <Text style={e.tituloSecao}>{eixo.nome}</Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginTop: mm(1) }}>
        {eixo.valores.map((v, i) => (
          <View key={i} style={e.valorChip}>
            <Text style={e.tabelaCelula}>{v.rotulo}</Text>
          </View>
        ))}
      </View>
    </View>
  );
}

/**
 * Valor · Ref. · Medida em até 2 blocos lado a lado, com a REF em azul (a mesma ordem da página do produto no site).
 * Uma tabela que não cabe continua na página seguinte, sem partir uma linha ao meio.
 */
function TabelaMedidas({ tabela }: { tabela: TabelaMedidasPdf }) {
  return (
    <View style={[e.secao, { marginTop: mm(5) }]}>
      <View style={{ flexDirection: 'row', gap: mm(8) }}>
        {tabela.blocos.map((linhas, i) => (
          <View key={i} style={{ flex: 1 }}>
            <View wrap={false} style={e.tabelaLinha}>
              <Text style={[e.rotulo, e.colValor]}>{tabela.nomeEixo}</Text>
              {tabela.temRef ? <Text style={[e.rotulo, e.colRef]}>Ref.</Text> : null}
              {tabela.temMedida ? <Text style={[e.rotulo, e.colMedida]}>Medida</Text> : null}
            </View>
            {linhas.map((linha) => (
              <View key={linha.id} wrap={false} style={e.tabelaLinha}>
                <Text style={[e.tabelaCelula, e.colValor]}>{linha.rotulo}</Text>
                {tabela.temRef ? <Text style={[e.tabelaRef, e.colRef]}>{linha.ref ?? '—'}</Text> : null}
                {tabela.temMedida ? <Text style={[e.tabelaCelula, e.colMedida]}>{linha.medida ?? '—'}</Text> : null}
              </View>
            ))}
          </View>
        ))}
        {tabela.blocos.length === 1 ? <View style={{ flex: 1 }} /> : null}
      </View>
      {tabela.restantes > 0 ? (
        <Text style={e.nota}>
          + {tabela.restantes} {plural(tabela.restantes, 'valor', 'valores')} no catálogo online
        </Text>
      ) : null}
    </View>
  );
}

function Cabeca({ produto }: { produto: ProdutoPdf }) {
  return (
    <>
      {produto.rotuloRef ? <Etiqueta texto={produto.rotuloRef} /> : null}
      <Text style={[e.nome, { fontSize: produto.nome.length > NOME_LONGO ? T.nomeLongo : T.nome }]}>{produto.nome}</Text>
      <Text style={e.resumo}>{produto.resumo}</Text>
    </>
  );
}

/** Sem nada embaixo da foto, ela cresce; com a tabela longa (mais de 5 linhas por bloco), encolhe para tudo caber na página. */
function tamanhoDaFoto({ grade }: ProdutoPdf, textos: EixoPdf[]): number {
  if (!grade.medidas && textos.length === 0) return FOTO.semTabela;
  if ((grade.medidas?.blocos[0]?.length ?? 0) > LINHAS_DE_UM_BLOCO) return FOTO.comTabelaLonga;
  return FOTO.normal;
}

/** A foto grande à esquerda, a ficha e as cores à direita; embaixo, os eixos de texto, a tabela e a nota dos indisponíveis. */
function Corpo({ produto, recursos }: { produto: ProdutoPdf; recursos: RecursosPdf }) {
  const { grade } = produto;
  const eixos = [grade.valores, grade.secundario].filter((eixo): eixo is EixoPdf => eixo !== null);
  const textos = eixos.filter((eixo) => eixo.tipo === 'texto');
  const tamanho = tamanhoDaFoto(produto, textos);
  return (
    <>
      <View style={{ flexDirection: 'row', marginTop: mm(5) }}>
        <QuadroFoto src={srcDaFoto(recursos, produto.fotos[0])} tamanho={tamanho} />
        <View style={{ flex: 1, paddingLeft: VAO }}>
          <Ficha itens={produto.ficha} />
          {eixos
            .filter((eixo) => eixo.tipo === 'cor')
            .map((eixo) => (
              <Cores key={eixo.nome} eixo={eixo} />
            ))}
        </View>
      </View>
      {textos.map((eixo) => (
        <Valores key={eixo.nome} eixo={eixo} />
      ))}
      {grade.medidas ? <TabelaMedidas tabela={grade.medidas} /> : null}
      {grade.indisponiveis ? <Text style={e.nota}>{grade.indisponiveis}</Text> : null}
    </>
  );
}

type Props = { pagina: Extract<PaginaPdf, { tipo: 'produto' }>; doc: DocumentoPdf; recursos: RecursosPdf };

/** A página de um produto (spec da 7c, §4.2): a faixa azul, a REF, o nome, o resumo, a foto, a ficha, as cores e a tabela. */
export function PaginaProduto({ pagina, doc, recursos }: Props) {
  const { produto } = pagina;
  return (
    <Folha faixa={`${pagina.linha} · ${produto.categoria}`} rodape={{ texto: doc.rodape, numerada: false }}>
      <Cabeca produto={produto} />
      <Corpo produto={produto} recursos={recursos} />
    </Folha>
  );
}
