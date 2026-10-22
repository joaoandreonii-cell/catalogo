import { Image, Link, Text, View } from '@react-pdf/renderer';
import type { ItemFicha } from '../../src/lib/conteudo/esquemas';
import type { DocumentoPdf, PaginaPdf } from '../../src/lib/pdf/documento';
import { LINHAS_DE_UM_BLOCO, type EixoPdf, type FotoProdutoPdf, type GradePdf, type ProdutoPdf, type TabelaMedidasPdf } from '../../src/lib/pdf/produto';
import { CORES_PDF as C } from '../../src/lib/pdf/tokens';
import { plural } from '../../src/lib/texto/plural';
import { e, FOTO, LARGURA_UTIL, mm, T, VAO } from './estilos';
import { srcDaFoto, type RecursosPdf } from './fotos-pdf';
import { Etiqueta, Folha } from './moldura';

/** Acima disso o nome usa a letra menor, para caber em 2 ou 3 linhas. */
const NOME_LONGO = 48;
/** Um item de ficha não parte entre páginas, a não ser que o valor seja tão longo que não caberia numa página (o fim ficaria cortado). */
const VALOR_QUE_PODE_PARTIR = 600;

function QuadroFoto({ src, tamanho }: { src: string; tamanho: number }) {
  return (
    <View style={[e.quadroFoto, { width: tamanho, height: tamanho }]}>
      <Image src={src} style={e.foto} />
    </View>
  );
}

/** A foto e, se for de uma variante, a legenda azul com o nome e a REF embaixo (como na galeria do site). */
function FotoComLegenda({ foto, recursos, tamanho }: { foto: FotoProdutoPdf; recursos: RecursosPdf; tamanho: number }) {
  return (
    <View wrap={false} style={{ width: tamanho }}>
      <QuadroFoto src={srcDaFoto(recursos, foto)} tamanho={tamanho} />
      {foto.legenda ? (
        <View style={e.legenda}>
          <Text style={e.legendaNome}>{foto.legenda.rotulo}</Text>
          {foto.legenda.ref ? <Text style={e.legendaRef}>REF. {foto.legenda.ref}</Text> : null}
        </View>
      ) : null}
    </View>
  );
}

function emColunas<T>(itens: T[], colunas: number): T[][] {
  const porColuna = Math.ceil(itens.length / colunas);
  return Array.from({ length: colunas }, (_, i) => itens.slice(i * porColuna, (i + 1) * porColuna)).filter((coluna) => coluna.length > 0);
}

/** Ficha técnica: o rótulo pequeno em cima e o valor grande embaixo (a coluna é estreita para os dois lado a lado). */
function Ficha({ itens, colunas = 1 }: { itens: ItemFicha[]; colunas?: number }) {
  if (itens.length === 0) return null;
  return (
    <View style={e.secao}>
      <Text style={e.tituloSecao}>Ficha técnica</Text>
      <View style={{ flexDirection: 'row', gap: VAO }}>
        {emColunas(itens, colunas).map((coluna, i) => (
          <View key={i} style={{ flex: 1 }}>
            {coluna.map((item, j) => (
              <View key={j} wrap={item.valor.length > VALOR_QUE_PODE_PARTIR} style={e.fichaItem}>
                <Text style={e.rotulo}>{item.rotulo}</Text>
                <Text style={e.fichaValor}>{item.valor}</Text>
              </View>
            ))}
          </View>
        ))}
      </View>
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
          <View key={i} wrap={false} style={e.amostraLinha}>
            <View style={[e.amostra, { backgroundColor: v.hex ?? C.fundoFoto }]} />
            <Text style={e.amostraNome}>{v.rotulo}</Text>
          </View>
        ))}
        {eixo.sortidas ? (
          <View wrap={false} style={e.amostraLinha}>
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
          <View key={i} wrap={false} style={e.valorChip}>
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

/** Os eixos sem tabela: os de cor viram amostras; os de texto, caixinhas. */
function eixosSemTabela(grade: GradePdf) {
  const eixos = [grade.valores, grade.secundario].filter((eixo): eixo is EixoPdf => eixo !== null);
  return { cores: eixos.filter((eixo) => eixo.tipo === 'cor'), textos: eixos.filter((eixo) => eixo.tipo === 'texto') };
}

/** O que vem embaixo das fotos nos dois layouts: os eixos de texto, a tabela e a nota dos indisponíveis. */
function Complementos({ grade, textos }: { grade: GradePdf; textos: EixoPdf[] }) {
  return (
    <>
      {textos.map((eixo) => (
        <Valores key={eixo.nome} eixo={eixo} />
      ))}
      {grade.medidas ? <TabelaMedidas tabela={grade.medidas} /> : null}
      {grade.indisponiveis ? <Text style={e.nota}>{grade.indisponiveis}</Text> : null}
    </>
  );
}

/** Sem nada embaixo da foto, ela cresce; com a tabela longa (mais de 5 linhas por bloco), encolhe para tudo caber na página. */
function tamanhoDaFoto({ grade }: ProdutoPdf, textos: EixoPdf[]): number {
  if (!grade.medidas && textos.length === 0) return FOTO.semTabela;
  if ((grade.medidas?.blocos[0]?.length ?? 0) > LINHAS_DE_UM_BLOCO) return FOTO.comTabelaLonga;
  return FOTO.normal;
}

/** Produto de uma foto: a foto grande à esquerda, a ficha e as cores à direita, o resto embaixo. */
function UmaFoto({ produto, recursos }: { produto: ProdutoPdf; recursos: RecursosPdf }) {
  const { cores, textos } = eixosSemTabela(produto.grade);
  return (
    <>
      {/* flex-start: sem isso a foto (que não parte entre páginas) estica até o fim da ficha, e uma ficha mais alta que a página leva a coluna inteira para a página seguinte. */}
      <View style={{ flexDirection: 'row', alignItems: 'flex-start', marginTop: mm(5) }}>
        <FotoComLegenda foto={produto.fotos[0]} recursos={recursos} tamanho={tamanhoDaFoto(produto, textos)} />
        <View style={{ flex: 1, paddingLeft: VAO }}>
          <Ficha itens={produto.ficha} />
          {cores.map((eixo) => (
            <Cores key={eixo.nome} eixo={eixo} />
          ))}
        </View>
      </View>
      <Complementos grade={produto.grade} textos={textos} />
    </>
  );
}

/** Produto com 2 ou 3 variantes fotografadas: as fotos lado a lado, cada uma com a legenda; a ficha em 2 colunas embaixo. */
function ComVariantes({ produto, recursos }: { produto: ProdutoPdf; recursos: RecursosPdf }) {
  const { cores, textos } = eixosSemTabela(produto.grade);
  const n = produto.fotos.length;
  const tamanho = (LARGURA_UTIL - VAO * (n - 1)) / n;
  return (
    <>
      <View style={{ flexDirection: 'row', gap: VAO, marginTop: mm(5) }}>
        {produto.fotos.map((foto) => (
          <FotoComLegenda key={foto.arquivo} foto={foto} recursos={recursos} tamanho={tamanho} />
        ))}
      </View>
      <View style={{ marginTop: mm(6) }}>
        <Ficha itens={produto.ficha} colunas={2} />
      </View>
      {cores.map((eixo) => (
        <Cores key={eixo.nome} eixo={eixo} />
      ))}
      <Complementos grade={produto.grade} textos={textos} />
    </>
  );
}

/** O botão amarelo que abre a página do produto no site, onde se monta o pedido (no celular, é só tocar). */
function LinkPedido({ url }: { url: string }) {
  return (
    <Link src={url} style={e.pedido}>
      <View wrap={false} style={e.pedidoBotao}>
        <Text style={e.pedidoTexto}>Ver no catálogo online e fazer o pedido</Text>
        <Text style={e.pedidoSeta}>→</Text>
      </View>
    </Link>
  );
}

type Props = { pagina: Extract<PaginaPdf, { tipo: 'produto' }>; doc: DocumentoPdf; recursos: RecursosPdf };

/** A página de um produto (spec da 7c, §4.2): a faixa azul, a REF, o nome, o resumo, as fotos, a ficha, as cores, a tabela e o botão de pedido. */
export function PaginaProduto({ pagina, doc, recursos }: Props) {
  const { produto } = pagina;
  return (
    <Folha faixa={`${pagina.linha} · ${produto.categoria}`} rodape={{ texto: doc.rodape, numerada: false }}>
      <Cabeca produto={produto} />
      {produto.fotos.length > 1 ? <ComVariantes produto={produto} recursos={recursos} /> : <UmaFoto produto={produto} recursos={recursos} />}
      <LinkPedido url={produto.url} />
    </Folha>
  );
}
